import { describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { testEnv } from "../../test/env";

describe("GET /health", () => {
  const app = createApp();

  it.each(["/health", "/v1/health"])("%s responde con el estado del servicio", async (path) => {
    const res = await app.request(path, {}, testEnv);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "ok",
      environment: "development",
      version: "0.0.0-test",
      mail: "console",
    });
  });

  it("dice qué proveedor envía el código, sin exponer llaves", async () => {
    const staging = { ENVIRONMENT: "staging" as const };
    const mail = async (env: Record<string, string>) =>
      (
        (await (await app.request("/health", {}, { ...staging, ...env })).json()) as {
          mail: string;
        }
      ).mail;
    expect(await mail({})).toBe("none");
    expect(await mail({ RESEND_API_KEY: "re_secreta" })).toBe("resend");
    expect(await mail({ RESEND_API_KEY: "re_x", SMTP_USER: "a@b.co", SMTP_PASSWORD: "x" })).toBe(
      "smtp",
    );
    const body = await (
      await app.request("/health", {}, { ...staging, RESEND_API_KEY: "re_secreta" })
    ).text();
    expect(body).not.toContain("re_secreta");
  });

  it("usa 'dev' si no hay versión configurada", async () => {
    const res = await app.request("/health", {}, { ENVIRONMENT: "preview" });
    expect(await res.json()).toMatchObject({ version: "dev" });
  });
});
