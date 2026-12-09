import { Text, View } from "react-native";
import { useI18n } from "../i18n/i18n";
import { useTheme } from "../theme/theme";

export type CaptchaPhase = "checking" | "ready" | "failed";

/** Línea discreta bajo el formulario: la verificación pasa sola y solo se avisa cómo va. */
export function CaptchaStatus({ phase }: { readonly phase: CaptchaPhase }) {
  const { t } = useI18n();
  const { colors, fontSize, space } = useTheme();
  const text =
    phase === "ready"
      ? t("signIn.captchaDone")
      : phase === "failed"
        ? t("signIn.captchaFailed")
        : t("signIn.captchaChecking");
  return (
    <View
      testID="signin-captcha-status"
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: space.xs,
      }}
    >
      <Text
        accessibilityLiveRegion="polite"
        style={{
          color: phase === "failed" ? colors.expense : colors.textMuted,
          fontSize: fontSize.caption,
          textAlign: "center",
        }}
      >
        {phase === "ready" ? "✓ " : "🛡 "}
        {text}
      </Text>
    </View>
  );
}
