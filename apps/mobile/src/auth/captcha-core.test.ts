import { describe, expect, it } from "vitest";
import { captchaUrl, parseCaptchaMessage, webCaptchaPlan } from "./captcha-core";

describe("captcha", () => {
  it("arma la URL de la página con la llave y el idioma", () => {
    expect(captchaUrl("https://lukas.pages.dev/", "0x4AAAAAAAAAAAAAAA", "es")).toBe(
      "https://lukas.pages.dev/captcha/turnstile?sitekey=0x4AAAAAAAAAAAAAAA&lang=es",
    );
  });

  it("en el teléfono pide el widget invisible", () => {
    expect(captchaUrl("https://lukas.pages.dev", "0x4AAAAAAAAAAAAAAA", "en", "inline")).toBe(
      "https://lukas.pages.dev/captcha/turnstile?sitekey=0x4AAAAAAAAAAAAAAA&lang=en&mode=inline",
    );
  });

  it("en la web pone el widget en la pantalla y recarga una sola vez si está aislada", () => {
    expect(webCaptchaPlan(false, false)).toBe("inline");
    expect(webCaptchaPlan(false, true)).toBe("inline");
    expect(webCaptchaPlan(true, false)).toBe("reload");
    expect(webCaptchaPlan(true, true)).toBe("popup");
  });

  it("no recarga la página si se perderían datos registrados sin sesión", () => {
    expect(webCaptchaPlan(true, false, true)).toBe("popup");
    expect(webCaptchaPlan(false, false, true)).toBe("inline");
  });

  it("solo acepta mensajes de la página del captcha", () => {
    const token = "aaaa.bbbb.cccc";
    expect(parseCaptchaMessage(JSON.stringify({ type: "token", token }))).toEqual({
      type: "token",
      token,
    });
    expect(parseCaptchaMessage({ type: "token", token })).toEqual({ type: "token", token });
    expect(parseCaptchaMessage({ type: "expired" })).toEqual({ type: "expired" });
    expect(parseCaptchaMessage({ type: "interactive" })).toEqual({ type: "interactive" });
    expect(parseCaptchaMessage({ type: "error", code: 110200 })).toEqual({
      type: "error",
      code: "110200",
    });
    expect(parseCaptchaMessage({ type: "token", token: "<script>" })).toBeNull();
    expect(parseCaptchaMessage({ type: "token", token: 1 })).toBeNull();
    expect(parseCaptchaMessage("no es json")).toBeNull();
    expect(parseCaptchaMessage(null)).toBeNull();
    expect(parseCaptchaMessage({ type: "otro" })).toBeNull();
  });
});
