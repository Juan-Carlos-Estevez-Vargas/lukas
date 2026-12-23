import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalDatabase } from "../data/provider";
import { useI18n } from "../i18n/i18n";
import { useTheme } from "../theme/theme";
import { useSession } from "./session";

/**
 * Sin sesión (FIN-417) la app se usa igual, pero los datos solo están en el dispositivo: la franja
 * de arriba lo recuerda todo el tiempo y lleva a iniciar sesión. No se puede cerrar.
 */
export function GuestFrame({ children }: { readonly children: ReactNode }) {
  const { state } = useSession();
  const insets = useSafeAreaInsets();
  if (state.status !== "signedOut") return <>{children}</>;
  return (
    <View style={{ flex: 1 }}>
      <GuestBanner top={insets.top} />
      {/* La franja ya ocupa la zona segura de arriba: las pantallas no la vuelven a sumar. */}
      <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0 }}>
        <View style={{ flex: 1 }}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}

function GuestBanner({ top }: { readonly top: number }) {
  const { t } = useI18n();
  const { colors, space, radius, fontSize, fontWeight } = useTheme();
  const database = useLocalDatabase();
  // En la web la base vive en memoria (ADR 0005): se pierde al cerrar la pestaña.
  const inMemory = database.status === "ready" && !database.persistent;
  return (
    <View
      testID="guest-banner"
      accessibilityRole="alert"
      style={{
        paddingTop: top + space.sm,
        paddingBottom: space.sm,
        paddingHorizontal: space.lg,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        borderLeftWidth: 4,
        borderLeftColor: colors.warning,
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={{ color: colors.warning, fontSize: fontSize.body, fontWeight: fontWeight.bold }}
        >
          ⚠️ {t("guest.title")}
        </Text>
        <Text
          style={{
            color: colors.textMuted,
            fontSize: fontSize.caption + 1,
            lineHeight: (fontSize.caption + 1) * 1.4,
          }}
        >
          {t(inMemory ? "guest.bodyWeb" : "guest.body")}
        </Text>
      </View>
      <Pressable
        testID="guest-sign-in"
        accessibilityRole="button"
        accessibilityLabel={t("guest.signIn")}
        hitSlop={8}
        onPress={() => router.push("/(auth)/sign-in")}
        style={({ pressed }) => ({
          paddingHorizontal: space.md,
          paddingVertical: space.sm,
          borderRadius: radius.pill,
          backgroundColor: colors.primary,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Text
          style={{
            color: colors.onPrimary,
            fontSize: fontSize.caption + 1,
            fontWeight: fontWeight.bold,
          }}
        >
          {t("guest.signIn")}
        </Text>
      </Pressable>
    </View>
  );
}
