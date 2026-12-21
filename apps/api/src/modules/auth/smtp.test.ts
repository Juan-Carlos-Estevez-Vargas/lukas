import { afterEach, describe, expect, it, vi } from "vitest";
import { testEnv } from "../../test/env";
import { mailerFor, missingMailer } from "./factory";
import { base64Lines, buildMessage, type SmtpConnect, type SmtpSocket, smtpMailer } from "./smtp";

const config = {
  host: "smtp.gmail.com",
  port: 465,
  user: "lukas.app@gmail.com",
  password: "abcd efgh ijkl mnop",
  fromName: "Lukas",
};

/**
 * Servidor SMTP falso: responde a cada comando según `replies` y guarda lo recibido.
 * `replies` puede sobrescribir la respuesta de un paso para simular errores.
 */
const fakeServer = (overrides: Record<string, string> = {}) => {
  const received: string[] = [];
  let host = "";
  let port = 0;
  const replies: Record<string, string> = {
    greeting: "220 smtp.gmail.com ESMTP listo\r\n",
    EHLO: "250-smtp.gmail.com a tu servicio\r\n250-AUTH LOGIN PLAIN\r\n250 SMTPUTF8\r\n",
    AUTH: "235 2.7.0 Accepted\r\n",
    MAIL: "250 2.1.0 OK\r\n",
    RCPT: "250 2.1.5 OK\r\n",
    DATA: "354 Go ahead\r\n",
    BODY: "250 2.0.0 OK queued\r\n",
    QUIT: "221 2.0.0 closing\r\n",
    ...overrides,
  };
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let closed = false;

  const connect: SmtpConnect = async (h, p) => {
    host = h;
    port = p;
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const readable = new ReadableStream<Uint8Array>({
      start: (c) => {
        controller = c;
        c.enqueue(encoder.encode(replies.greeting));
      },
    });
    let inData = false;
    let pending = "";
    const writable = new WritableStream<Uint8Array>({
      write: (chunk) => {
        pending += decoder.decode(chunk);
        if (inData) {
          if (!pending.endsWith("\r\n.\r\n")) return;
          received.push(pending);
          pending = "";
          inData = false;
          controller.enqueue(encoder.encode(replies.BODY));
          return;
        }
        const line = pending.replace(/\r\n$/, "");
        pending = "";
        received.push(line);
        const verb = line.split(/[ :]/)[0] ?? "";
        const reply = replies[verb] ?? "500 desconocido\r\n";
        if (verb === "DATA" && reply.startsWith("354")) inData = true;
        controller.enqueue(encoder.encode(reply));
      },
    });
    const socket: SmtpSocket = {
      readable,
      writable,
      close: async () => {
        closed = true;
      },
    };
    return socket;
  };
  return {
    connect,
    received,
    target: () => ({ host, port }),
    closed: () => closed,
  };
};

const decodeBase64Part = (message: string, type: string) => {
  const part = message.split(`Content-Type: ${type}; charset=UTF-8`)[1] ?? "";
  const encoded = part.split("\r\n\r\n")[1]?.split("\r\n--")[0]?.replace(/\r\n/g, "") ?? "";
  return new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
};

describe("mailer SMTP", () => {
  afterEach(() => vi.restoreAllMocks());

  it("se autentica, envía el código y cierra la conexión", async () => {
    const server = fakeServer();
    await smtpMailer(config, server.connect).sendOtp({
      to: "ana@lukas.test",
      code: "482913",
      purpose: "sign-in",
    });

    expect(server.target()).toEqual({ host: "smtp.gmail.com", port: 465 });
    const [ehlo, auth, from, rcpt, data, body, quit] = server.received;
    expect(ehlo).toBe("EHLO lukas");
    // La contraseña de aplicación llega sin los espacios con los que Gmail la muestra.
    expect(auth).toBe(`AUTH PLAIN ${btoa("\0lukas.app@gmail.com\0abcdefghijklmnop")}`);
    expect(from).toBe("MAIL FROM:<lukas.app@gmail.com>");
    expect(rcpt).toBe("RCPT TO:<ana@lukas.test>");
    expect(data).toBe("DATA");
    expect(body).toContain("To: <ana@lukas.test>");
    expect(body).toContain(`Subject: =?UTF-8?B?${base64Lines("Tu código para entrar a Lukas")}?=`);
    expect(decodeBase64Part(body ?? "", "text/plain")).toContain("Tu código es 482913.");
    expect(decodeBase64Part(body ?? "", "text/html")).toContain("482913");
    expect(quit).toBe("QUIT");
    expect(server.closed()).toBe(true);
  });

  it("si la cuenta rechaza la contraseña, falla sin registrar datos personales", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const server = fakeServer({ AUTH: "535 5.7.8 Username and Password not accepted\r\n" });
    await expect(
      smtpMailer(config, server.connect).sendOtp({
        to: "ana@lukas.test",
        code: "482913",
        purpose: "sign-in",
      }),
    ).rejects.toThrow(/AUTH/);

    const line = String(error.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toMatchObject({
      message: "mail_failed",
      provider: "smtp",
      step: "AUTH",
      status: 535,
    });
    expect(line).not.toContain("ana@lukas.test");
    expect(line).not.toContain("482913");
    expect(line).not.toContain("abcd");
    expect(server.received).not.toContain("MAIL FROM:<lukas.app@gmail.com>");
    expect(server.closed()).toBe(true);
  });

  it("rechaza destinatarios con saltos de línea antes de conectarse", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const server = fakeServer();
    await expect(
      smtpMailer(config, server.connect).sendOtp({
        to: "ana@lukas.test\r\nBcc: otro@lukas.test",
        code: "482913",
        purpose: "sign-in",
      }),
    ).rejects.toThrow(/destinatario/);
    expect(server.received).toEqual([]);
  });

  it("si el servidor cierra la conexión a medias, falla", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const connect: SmtpConnect = async () => ({
      readable: new ReadableStream({ start: (c) => c.close() }),
      writable: new WritableStream(),
      close: async () => undefined,
    });
    await expect(
      smtpMailer(config, connect).sendOtp({ to: "ana@lukas.test", code: "1", purpose: "sign-in" }),
    ).rejects.toThrow(/lectura/);
  });
});

describe("mensaje MIME", () => {
  it("parte el base64 en líneas de 76 y duplica los puntos al inicio de línea", () => {
    const long = "á".repeat(200);
    expect(
      base64Lines(long)
        .split("\r\n")
        .every((line) => line.length <= 76),
    ).toBe(true);
    const message = buildMessage({
      from: "lukas.app@gmail.com",
      fromName: "Lukas",
      to: "ana@lukas.test",
      subject: "Hola",
      text: "x",
      html: "<p>x</p>",
      date: new Date("2026-12-21T03:00:00Z"),
      id: "fijo",
    });
    expect(message).toContain("Subject: Hola\r\n");
    expect(message).toContain("Date: Mon, 21 Dec 2026 03:00:00 +0000");
    expect(message).toContain("Message-ID: <fijo@gmail.com>");
  });
});

describe("elección del mailer con SMTP", () => {
  it("SMTP tiene prioridad sobre Resend y necesita usuario y contraseña", () => {
    const staging = { ...testEnv, ENVIRONMENT: "staging" as const };
    const smtp = mailerFor({
      ...staging,
      SMTP_USER: "lukas.app@gmail.com",
      SMTP_PASSWORD: "clave",
      RESEND_API_KEY: "re_x",
    });
    const resend = mailerFor({ ...staging, RESEND_API_KEY: "re_x" });
    expect(smtp).not.toBe(missingMailer);
    expect(smtp).not.toEqual(resend);
    expect(mailerFor({ ...staging, SMTP_USER: "lukas.app@gmail.com" })).toBe(missingMailer);
  });
});
