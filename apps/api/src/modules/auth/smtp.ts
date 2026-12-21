import { log } from "../../http/request-context";
import { type Mailer, otpEmail } from "./mailer";

/** Lo mínimo de un socket TCP de Workers (`cloudflare:sockets`) que usa el cliente SMTP. */
export interface SmtpSocket {
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<Uint8Array>;
  close(): Promise<void>;
}

/** Abre una conexión TLS directa (puerto 465). Se inyecta en las pruebas. */
export type SmtpConnect = (host: string, port: number) => Promise<SmtpSocket>;

export interface SmtpConfig {
  readonly host: string;
  readonly port: number;
  /** Usuario de la cuenta, p. ej. la dirección de Gmail. También es el remitente. */
  readonly user: string;
  /** Contraseña de aplicación (Gmail la muestra con espacios; se quitan). */
  readonly password: string;
  /** Nombre visible del remitente. */
  readonly fromName: string;
}

export const DEFAULT_SMTP_HOST = "smtp.gmail.com";
export const DEFAULT_SMTP_PORT = 465;
const TIMEOUT_MS = 15_000;

/** Conexión real con TLS implícito. `cloudflare:sockets` solo existe dentro de Workers. */
const workersConnect: SmtpConnect = async (host, port) => {
  const { connect } = await import("cloudflare:sockets");
  return connect({ hostname: host, port }, { secureTransport: "on", allowHalfOpen: false });
};

class SmtpError extends Error {
  constructor(
    readonly step: string,
    readonly code: number,
  ) {
    super(`SMTP falló en ${step} (${code})`);
  }
}

const encoder = new TextEncoder();

/** Base64 de un texto UTF-8, en líneas de 76 caracteres como pide MIME. */
export const base64Lines = (text: string): string => {
  let binary = "";
  for (const byte of encoder.encode(text)) binary += String.fromCharCode(byte);
  return (btoa(binary).match(/.{1,76}/g) ?? []).join("\r\n");
};

/** Encabezado con caracteres no ASCII (RFC 2047). */
const encodeHeader = (value: string): string =>
  /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${base64Lines(value).replace(/\r\n/g, "")}?=`;

const hasLineBreak = (value: string) => /[\r\n]/.test(value);

/** Mensaje MIME con texto y HTML en base64: sin líneas largas ni problemas con tildes. */
export const buildMessage = (input: {
  from: string;
  fromName: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  date?: Date;
  id?: string;
}): string => {
  const boundary = `lukas-${input.id ?? crypto.randomUUID()}`;
  const domain = input.from.split("@")[1] ?? "lukas.local";
  return [
    `From: ${encodeHeader(input.fromName)} <${input.from}>`,
    `To: <${input.to}>`,
    `Subject: ${encodeHeader(input.subject)}`,
    `Date: ${(input.date ?? new Date()).toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${input.id ?? crypto.randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64Lines(input.text),
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64Lines(input.html),
    `--${boundary}--`,
    "",
  ].join("\r\n");
};

/** Lee respuestas SMTP completas (las multilínea terminan con `250 ` en vez de `250-`). */
const replyReader = (readable: ReadableStream<Uint8Array>) => {
  const reader = readable.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  return async (): Promise<number> => {
    for (;;) {
      const lines = buffer.split("\r\n");
      for (let i = 0; i < lines.length - 1; i++) {
        const match = /^(\d{3}) /.exec(lines[i] ?? "");
        if (match) {
          buffer = lines.slice(i + 1).join("\r\n");
          return Number(match[1]);
        }
      }
      const { value, done } = await reader.read();
      if (done) throw new SmtpError("lectura", 0);
      buffer += decoder.decode(value, { stream: true });
    }
  };
};

/** Envía un correo por SMTP con TLS implícito y AUTH PLAIN. */
export const sendSmtp = async (
  config: SmtpConfig,
  mail: { to: string; subject: string; text: string; html: string },
  connect: SmtpConnect = workersConnect,
): Promise<void> => {
  if (hasLineBreak(mail.to) || hasLineBreak(config.user) || !mail.to.includes("@")) {
    throw new SmtpError("destinatario", 0);
  }
  const socket = await connect(config.host, config.port);
  const writer = socket.writable.getWriter();
  const read = replyReader(socket.readable);
  const send = (line: string) => writer.write(encoder.encode(`${line}\r\n`));
  const expect = async (step: string, ...codes: number[]) => {
    const code = await read();
    if (!codes.includes(code)) throw new SmtpError(step, code);
  };
  const password = config.password.replace(/\s+/g, "");
  const { text, html, subject, to } = mail;

  const conversation = async () => {
    await expect("saludo", 220);
    await send("EHLO lukas");
    await expect("EHLO", 250);
    await send(`AUTH PLAIN ${btoa(`\0${config.user}\0${password}`)}`);
    await expect("AUTH", 235);
    await send(`MAIL FROM:<${config.user}>`);
    await expect("MAIL FROM", 250);
    await send(`RCPT TO:<${to}>`);
    await expect("RCPT TO", 250, 251);
    await send("DATA");
    await expect("DATA", 354);
    const body = buildMessage({
      from: config.user,
      fromName: config.fromName,
      to,
      subject,
      text,
      html,
    })
      // Dot-stuffing: una línea que empieza con "." se duplica para no cortar el mensaje.
      .replace(/\r\n\./g, "\r\n..");
    await writer.write(encoder.encode(`${body}\r\n.\r\n`));
    await expect("envío", 250);
    await send("QUIT");
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new SmtpError("tiempo", 0)), TIMEOUT_MS);
  });
  try {
    await Promise.race([conversation(), timeout]);
  } finally {
    clearTimeout(timer);
    await socket.close().catch(() => undefined);
  }
};

/**
 * SMTP de una cuenta propia (p. ej. Gmail con contraseña de aplicación, gratis y hasta ~500
 * correos al día). Entrega a cualquier dirección sin comprar dominio. Nunca registra el
 * destinatario, el código ni la contraseña.
 */
export const smtpMailer = (config: SmtpConfig, connect?: SmtpConnect): Mailer => ({
  sendOtp: async ({ to, code, purpose }) => {
    const { subject, text, html } = otpEmail(code, purpose);
    try {
      await sendSmtp(config, { to, subject, text, html }, connect);
    } catch (error) {
      const fields =
        error instanceof SmtpError
          ? { step: error.step, status: error.code }
          : { step: "conexión", status: 0 };
      log("error", "mail_failed", { provider: "smtp", ...fields, purpose });
      throw error;
    }
  },
});
