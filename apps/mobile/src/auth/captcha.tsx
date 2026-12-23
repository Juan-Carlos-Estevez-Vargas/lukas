import { useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { webUrl } from "../config";
import { CAPTCHA_PATH, captchaUrl, parseCaptchaMessage } from "./captcha-core";
import { type CaptchaPhase, CaptchaStatus } from "./captcha-status";

export interface CaptchaProps {
  readonly siteKey: string;
  readonly lang: string;
  /** Token nuevo, o `null` cuando vence o falla. */
  readonly onToken: (token: string | null) => void;
  /** En la web, no recargar la página: hay datos sin sesión que solo viven en memoria. */
  readonly keepPage?: boolean;
}

/** En el teléfono la app nunca se aísla: no hay que recargar nada después de entrar. */
export const leaveCaptchaPage = (): boolean => false;

/**
 * Turnstile en Android e iOS: la página de la web dentro de un WebView invisible. Solo crece si
 * Cloudflare pide que la persona toque la casilla.
 */
export function Captcha({ siteKey, lang, onToken }: CaptchaProps) {
  const [phase, setPhase] = useState<CaptchaPhase>("checking");
  const [visible, setVisible] = useState(false);
  if (!webUrl) return null;
  const base = webUrl;
  return (
    <View testID="signin-captcha">
      <View style={{ height: visible ? 72 : 1, opacity: visible ? 1 : 0 }}>
        <WebView
          source={{ uri: captchaUrl(base, siteKey, lang, "inline") }}
          originWhitelist={[base, "https://challenges.cloudflare.com"]}
          javaScriptEnabled
          domStorageEnabled
          thirdPartyCookiesEnabled
          style={{ backgroundColor: "transparent" }}
          onShouldStartLoadWithRequest={(req) =>
            req.url.startsWith(`${base}${CAPTCHA_PATH}`) ||
            req.url.startsWith("https://challenges.cloudflare.com") ||
            req.url.startsWith("about:")
          }
          onMessage={(event) => {
            const message = parseCaptchaMessage(event.nativeEvent.data);
            if (!message) return;
            if (message.type === "interactive") return setVisible(true);
            const token = message.type === "token" ? message.token : null;
            setPhase(token ? "ready" : message.type === "error" ? "failed" : "checking");
            if (token) setVisible(false);
            onToken(token);
          }}
        />
      </View>
      <CaptchaStatus phase={phase} />
    </View>
  );
}
