import { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui";
import { useI18n } from "../i18n/i18n";
import {
  CAPTCHA_CHANNEL,
  captchaUrl,
  parseCaptchaMessage,
  SIGN_IN_PATH,
  webCaptchaPlan,
} from "./captcha-core";
import { type CaptchaPhase, CaptchaStatus } from "./captcha-status";

export interface CaptchaProps {
  readonly siteKey: string;
  readonly lang: string;
  readonly onToken: (token: string | null) => void;
  /** No recargar la página: hay datos sin sesión que solo viven en memoria (FIN-417). */
  readonly keepPage?: boolean;
}

interface TurnstileOptions {
  readonly sitekey: string;
  readonly action: string;
  readonly language: string;
  readonly appearance: "interaction-only";
  readonly size: "flexible";
  readonly callback: (token: string) => void;
  readonly "expired-callback": () => void;
  readonly "error-callback": (code: string) => boolean;
}

interface Turnstile {
  render(container: HTMLElement, options: TurnstileOptions): string | undefined;
  reset(id: string): void;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const RELOADED = "lukas.captcha.reloaded";
// Cloudflare cambia api.js sin aviso y pide no fijarlo con SRI ni copiarlo.
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let loading: Promise<Turnstile> | null = null;
const loadTurnstile = (): Promise<Turnstile> => {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile"));
    script.onerror = () => {
      loading = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(script);
  });
  return loading;
};

const reloadedOnce = (): boolean => sessionStorage.getItem(RELOADED) === "1";

/**
 * Después de entrar se vuelve a cargar la app aislada (COEP), que es lo que necesita SQLite. El token
 * de la sesión vive en `sessionStorage`, así que sobrevive a la recarga. Devuelve si recargó.
 */
export const leaveCaptchaPage = (): boolean => {
  if (window.crossOriginIsolated) return false;
  window.location.replace("/");
  return true;
};

/**
 * Turnstile en la web, dentro de la pantalla y sin botón: corre solo al abrirla y únicamente se ve
 * si Cloudflare necesita que la persona toque la casilla (FIN-415).
 */
export function Captcha({ siteKey, lang, onToken, keepPage = false }: CaptchaProps) {
  const [plan] = useState(() =>
    webCaptchaPlan(window.crossOriginIsolated, reloadedOnce(), keepPage),
  );

  useEffect(() => {
    if (plan === "reload") {
      sessionStorage.setItem(RELOADED, "1");
      window.location.replace(SIGN_IN_PATH);
    } else if (plan === "inline") {
      sessionStorage.removeItem(RELOADED);
    }
  }, [plan]);

  if (plan === "inline") return <InlineCaptcha siteKey={siteKey} lang={lang} onToken={onToken} />;
  if (plan === "popup") return <PopupCaptcha siteKey={siteKey} lang={lang} onToken={onToken} />;
  return <CaptchaStatus phase="checking" />;
}

function InlineCaptcha({ siteKey, lang, onToken }: CaptchaProps) {
  const box = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<CaptchaPhase>("checking");

  useEffect(() => {
    let id: string | undefined;
    let active = true;
    loadTurnstile().then(
      (turnstile) => {
        if (!active || !box.current) return;
        id = turnstile.render(box.current, {
          sitekey: siteKey,
          action: "send-otp",
          language: lang === "en" ? "en" : "es",
          appearance: "interaction-only",
          size: "flexible",
          callback: (token) => {
            setPhase("ready");
            onToken(token);
          },
          "expired-callback": () => {
            setPhase("checking");
            onToken(null);
            if (id) turnstile.reset(id);
          },
          "error-callback": () => {
            setPhase("failed");
            onToken(null);
            // Turnstile reintenta solo; devolver true evita que lo reporte como error sin manejar.
            return true;
          },
        });
      },
      () => {
        if (active) setPhase("failed");
      },
    );
    return () => {
      active = false;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, lang, onToken]);

  return (
    <div data-testid="signin-captcha" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div ref={box} />
      <CaptchaStatus phase={phase} />
    </div>
  );
}

/** Respaldo cuando la página no se puede servir sin aislar (servidor de desarrollo). */
function PopupCaptcha({ siteKey, lang, onToken }: CaptchaProps) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(CAPTCHA_CHANNEL);
    channel.onmessage = (event: MessageEvent) => {
      const message = parseCaptchaMessage(event.data);
      if (!message || message.type === "interactive") return;
      const token = message.type === "token" ? message.token : null;
      setDone(token !== null);
      onToken(token);
    };
    return () => channel.close();
  }, [onToken]);

  return done ? (
    <CaptchaStatus phase="ready" />
  ) : (
    <Button
      variant="plain"
      label={t("signIn.captcha")}
      onPress={() => {
        window.open(
          captchaUrl(window.location.origin, siteKey, lang),
          "lukas-captcha",
          "popup,width=360,height=420",
        );
      }}
    />
  );
}
