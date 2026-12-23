import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type AuthError, isSixDigitCode, looksLikeEmail } from "../../src/api/auth-client";
import { Captcha, leaveCaptchaPage } from "../../src/auth/captcha";
import { useSession } from "../../src/auth/session";
import { Body, Button, Field } from "../../src/components/ui";
import { turnstileSiteKey, webUrl } from "../../src/config";
import { useLocalDatabase } from "../../src/data/provider";
import { useI18n } from "../../src/i18n/i18n";
import type { Translate } from "../../src/i18n/translator";
import { rememberAcceptance } from "../../src/legal/consent";
import { syncStatus } from "../../src/sync/sync";
import { useTelemetry } from "../../src/telemetry/use-telemetry";
import { useTheme } from "../../src/theme/theme";

/** En el móvil el captcha necesita la web donde vive su página; en la web es el mismo origen. */
const siteKey = turnstileSiteKey && (Platform.OS === "web" || webUrl) ? turnstileSiteKey : null;

/** Ancho de la tarjeta: cómoda en el teléfono y centrada en el escritorio. */
const CARD_MAX_WIDTH = 440;

const serif = Platform.select({ web: "Georgia, 'Times New Roman', serif", ios: "Georgia" });

const describe = (t: Translate, error: AuthError): string => {
  switch (error.kind) {
    case "invalid":
      return t("signIn.invalidCode");
    case "rate_limited":
      return t("signIn.tooMany", { seconds: error.retryAfterSeconds });
    default:
      return t("signIn.network");
  }
};

/** Acceso sin contraseña: correo → código de 6 dígitos. El captcha corre solo, sin botón. */
export default function SignIn() {
  const telemetry = useTelemetry();
  const { t, locale } = useI18n();
  const { colors, space, radius, fontSize, fontWeight } = useTheme();
  const { client, signIn } = useSession();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Autorización previa, expresa e informada (Ley 1581, art. 9): sin aceptarla no se registra.
  const [accepted, setAccepted] = useState(false);
  const database = useLocalDatabase();
  // Cada token de Turnstile sirve una sola vez: tras usarlo se monta un widget nuevo.
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaRound, setCaptchaRound] = useState(0);
  // Si la persona pide el código antes de que termine la verificación, se envía al terminar.
  const [waitingCaptcha, setWaitingCaptcha] = useState(false);
  const onCaptcha = useCallback((token: string | null) => setCaptchaToken(token), []);
  // Lo registrado sin sesión (FIN-417) sube a la cuenta al entrar. En la web vive en memoria, así
  // que el captcha no puede recargar la página. `null` mientras se averigua.
  const [guestData, setGuestData] = useState<boolean | null>(null);
  useEffect(() => {
    if (database.status === "opening") return;
    if (database.status !== "ready") return setGuestData(false);
    let active = true;
    void syncStatus(database.db).then(
      (s) => active && setGuestData(s.pending > 0),
      () => active && setGuestData(false),
    );
    return () => {
      active = false;
    };
  }, [database]);

  const sendCode = async () => {
    const address = email.trim().toLowerCase();
    if (!looksLikeEmail(address)) return setError(t("signIn.invalidEmail"));
    if (!accepted) return setError(t("legal.signIn.required"));
    if (siteKey && !captchaToken) {
      setError(null);
      return setWaitingCaptcha(true);
    }
    setWaitingCaptcha(false);
    setBusy(true);
    setError(null);
    const result = await client.sendCode(address, captchaToken);
    setBusy(false);
    if (siteKey) {
      setCaptchaToken(null);
      setCaptchaRound((n) => n + 1);
    }
    if (!result.ok) return setError(describe(t, result.error));
    setEmail(address);
    setStep("code");
  };

  const pending = useRef(sendCode);
  pending.current = sendCode;
  useEffect(() => {
    if (waitingCaptcha && captchaToken) void pending.current();
  }, [waitingCaptcha, captchaToken]);

  const verify = async () => {
    if (!isSixDigitCode(code)) return setError(t("signIn.invalidCode"));
    setBusy(true);
    setError(null);
    const result = await client.verifyCode(email, code);
    if (!result.ok) {
      setBusy(false);
      return setError(describe(t, result.error));
    }
    // Se envía a la API con la sesión (ConsentGate); aquí queda la prueba de este teléfono.
    if (database.status === "ready") await rememberAcceptance(database.db).catch(() => undefined);
    telemetry.track("signed_in");
    await signIn(result.value);
    // Sin recargar si hay datos sin sesión: primero tienen que subir a la cuenta.
    if (!guestData) leaveCaptchaPage();
  };

  const link = (label: string, href: "/legal/privacy" | "/legal/terms") => (
    <Text
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={{ color: colors.primary, fontWeight: fontWeight.medium }}
    >
      {label}
    </Text>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: space.lg,
            gap: space.lg,
          }}
        >
          <View
            style={{
              width: "100%",
              maxWidth: CARD_MAX_WIDTH,
              alignSelf: "center",
              backgroundColor: colors.surface,
              borderRadius: radius.lg + 8,
              borderWidth: 1,
              borderColor: colors.border,
              padding: space.xl,
              gap: space.lg,
              shadowColor: "#0B1B2B",
              shadowOpacity: 0.08,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 8 },
              elevation: 3,
            }}
          >
            <View style={{ alignItems: "center", gap: space.md }}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: radius.lg,
                  backgroundColor: colors.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    color: colors.onPrimary,
                    fontSize: 28,
                    fontWeight: fontWeight.bold,
                    fontFamily: serif,
                  }}
                >
                  L
                </Text>
              </View>
              <View
                style={{
                  paddingHorizontal: space.md,
                  paddingVertical: space.xs,
                  borderRadius: radius.pill,
                  backgroundColor: `${colors.primary}1A`,
                }}
              >
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: fontSize.caption,
                    fontWeight: fontWeight.medium,
                  }}
                >
                  🔒 {t("signIn.badge")}
                </Text>
              </View>
              <Text
                accessibilityRole="header"
                style={{
                  color: colors.text,
                  fontSize: 28,
                  fontWeight: fontWeight.bold,
                  fontFamily: serif,
                  textAlign: "center",
                }}
              >
                {step === "email" ? t("signIn.title") : t("signIn.codeTitle")}
              </Text>
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: fontSize.body,
                  lineHeight: fontSize.body * 1.45,
                  textAlign: "center",
                }}
              >
                {step === "email" ? t("signIn.subtitle") : t("signIn.codeSentTo", { email })}
              </Text>
              {guestData ? (
                <Text
                  testID="signin-guest-data"
                  style={{
                    color: colors.text,
                    fontSize: fontSize.caption + 1,
                    lineHeight: (fontSize.caption + 1) * 1.45,
                    textAlign: "center",
                  }}
                >
                  {t("signIn.guestData")}
                </Text>
              ) : null}
            </View>

            {step === "email" ? (
              <View style={{ gap: space.md }}>
                <Field
                  testID="signin-email"
                  label={t("signIn.email")}
                  placeholder={t("signIn.emailPlaceholder")}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  onSubmitEditing={sendCode}
                />
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.sm }}>
                  <Pressable
                    testID="signin-accept"
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: accepted }}
                    accessibilityLabel={t("legal.signIn.accept")}
                    onPress={() => setAccepted((v) => !v)}
                    hitSlop={12}
                    style={{
                      width: 22,
                      height: 22,
                      marginTop: 1,
                      borderRadius: radius.sm,
                      borderWidth: 2,
                      borderColor: accepted ? colors.primary : colors.border,
                      backgroundColor: accepted ? colors.primary : colors.surface,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {accepted ? (
                      <Text style={{ color: colors.onPrimary, fontSize: 14, lineHeight: 16 }}>
                        ✓
                      </Text>
                    ) : null}
                  </Pressable>
                  <Text
                    style={{
                      flex: 1,
                      color: colors.text,
                      fontSize: fontSize.caption + 1,
                      lineHeight: (fontSize.caption + 1) * 1.5,
                    }}
                  >
                    {t("signIn.acceptPrefix")} {link(t("legal.privacy"), "/legal/privacy")}{" "}
                    {t("signIn.acceptAnd")} {link(t("legal.terms"), "/legal/terms")}.
                  </Text>
                </View>
                {error ? <Body tone="error">{error}</Body> : null}
                {waitingCaptcha ? <Body muted>{t("signIn.captchaRequired")}</Body> : null}
                <PillButton
                  label={t("signIn.sendCode")}
                  onPress={sendCode}
                  busy={busy || waitingCaptcha}
                />
                {siteKey && guestData !== null ? (
                  <Captcha
                    key={captchaRound}
                    siteKey={siteKey}
                    lang={locale}
                    onToken={onCaptcha}
                    keepPage={guestData}
                  />
                ) : null}
                <Button
                  variant="plain"
                  label={t("signIn.continueAsGuest")}
                  onPress={() => {
                    // Con datos sin sesión en memoria (web) nunca se recarga: se perderían.
                    if (guestData || !leaveCaptchaPage()) router.replace("/");
                  }}
                />
              </View>
            ) : (
              <View style={{ gap: space.md }}>
                <Field
                  testID="signin-code"
                  label={t("signIn.code")}
                  placeholder="••••••"
                  value={code}
                  onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
                  autoComplete="one-time-code"
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  maxLength={6}
                  returnKeyType="done"
                  onSubmitEditing={verify}
                  style={{
                    textAlign: "center",
                    fontSize: 24,
                    letterSpacing: 8,
                    fontWeight: fontWeight.bold,
                  }}
                />
                {error ? <Body tone="error">{error}</Body> : null}
                <PillButton label={t("signIn.verify")} onPress={verify} busy={busy} />
                <Button
                  variant="plain"
                  label={t("signIn.changeEmail")}
                  onPress={() => {
                    setStep("email");
                    setCode("");
                    setError(null);
                  }}
                />
              </View>
            )}
          </View>
          <Text
            style={{
              maxWidth: CARD_MAX_WIDTH,
              alignSelf: "center",
              color: colors.textMuted,
              fontSize: fontSize.caption,
              textAlign: "center",
            }}
          >
            {t("signIn.footer")}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Botón principal redondeado, como píldora, del ancho de la tarjeta. */
function PillButton({
  label,
  onPress,
  busy,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly busy: boolean;
}) {
  const { colors, space, radius, fontSize, fontWeight } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 52,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        opacity: busy ? 0.7 : pressed ? 0.85 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <Text
          style={{ color: colors.onPrimary, fontSize: fontSize.body, fontWeight: fontWeight.bold }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
