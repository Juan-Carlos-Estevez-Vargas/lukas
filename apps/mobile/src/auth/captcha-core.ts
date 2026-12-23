/** Ruta de la página del captcha en la web (`public/captcha/turnstile.html`). */
export const CAPTCHA_PATH = "/captcha/turnstile";

/** Nombre del canal por el que la ventana del captcha devuelve el token en la web. */
export const CAPTCHA_CHANNEL = "lukas-turnstile";

/**
 * Ruta de la pantalla de entrada en la web. `public/_headers` la sirve sin COEP para que el widget
 * de Turnstile pueda ir dentro de la página (FIN-415).
 */
export const SIGN_IN_PATH = "/sign-in";

/**
 * `inline`: el widget va dentro de la pantalla y solo se muestra si Cloudflare necesita que la
 * persona haga algo. `popup`: widget visible en una ventana aparte (respaldo).
 */
export type CaptchaMode = "inline" | "popup";

export function captchaUrl(
  base: string,
  siteKey: string,
  lang: string,
  mode: CaptchaMode = "popup",
): string {
  const query = new URLSearchParams({ sitekey: siteKey, lang });
  if (mode === "inline") query.set("mode", "inline");
  return `${base.replace(/\/+$/, "")}${CAPTCHA_PATH}?${query.toString()}`;
}

export type CaptchaMessage =
  | { readonly type: "token"; readonly token: string }
  | { readonly type: "expired" }
  /** Cloudflare pide que la persona toque la casilla: hay que mostrar el widget. */
  | { readonly type: "interactive" }
  | { readonly type: "error"; readonly code: string };

/** Lee lo que manda la página del captcha; ignora cualquier otra cosa. */
export function parseCaptchaMessage(data: unknown): CaptchaMessage | null {
  let value: unknown = data;
  if (typeof data === "string") {
    try {
      value = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof value !== "object" || value === null) return null;
  const m = value as Record<string, unknown>;
  if (m.type === "token" && typeof m.token === "string" && /^[\w.:-]{10,4096}$/.test(m.token)) {
    return { type: "token", token: m.token };
  }
  if (m.type === "expired") return { type: "expired" };
  if (m.type === "interactive") return { type: "interactive" };
  if (m.type === "error") return { type: "error", code: String(m.code ?? "") };
  return null;
}

/**
 * Qué hacer con el captcha en la web. La app corre aislada (COEP) para SQLite y ahí el iframe de
 * Cloudflare no carga; la pantalla de entrada se sirve sin aislar, así que si se llegó a ella
 * navegando dentro de la app se recarga una vez. Si sigue aislada (servidor de desarrollo) se usa la
 * ventana emergente. También si recargar borraría algo: en la web lo registrado sin sesión vive solo en
 * memoria (FIN-417) y tiene que seguir ahí al entrar para subir a la cuenta.
 */
export function webCaptchaPlan(
  isolated: boolean,
  alreadyReloaded: boolean,
  keepPage = false,
): CaptchaMode | "reload" {
  if (!isolated) return "inline";
  return alreadyReloaded || keepPage ? "popup" : "reload";
}
