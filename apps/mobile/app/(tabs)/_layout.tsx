import { Redirect, Tabs } from "expo-router";
import { type ColorValue, useWindowDimensions } from "react-native";
import { GuestFrame } from "../../src/auth/guest-banner";
import { useSession } from "../../src/auth/session";
import { TabIcon, type TabIconName } from "../../src/components/tab-icons";
import { Body, Button, Loading, Screen, Title } from "../../src/components/ui";
import { isDesktop } from "../../src/display/layout";
import { useI18n } from "../../src/i18n/i18n";
import { useOnboarding } from "../../src/onboarding/use-onboarding";
import { useSync } from "../../src/sync/use-sync";
import { useTheme } from "../../src/theme/theme";
import { TourTarget } from "../../src/tutorial/coach";

/** Ícono de la pestaña; las que explica el recorrido quedan marcadas para resaltarlas. */
const icon =
  (name: TabIconName) =>
  ({ color }: { color: ColorValue }) => (
    // El relleno de abajo (compensado con margen negativo) hace que el resaltado cubra también la
    // etiqueta de la pestaña sin mover nada.
    <TourTarget
      id={`tab.${name}`}
      style={{ paddingHorizontal: 18, paddingTop: 2, paddingBottom: 20, marginBottom: -18 }}
    >
      <TabIcon name={name} color={String(color)} />
    </TourTarget>
  );

export default function TabsLayout() {
  const { state } = useSession();
  const onboarding = useOnboarding();
  const { t } = useI18n();
  const { colors } = useTheme();
  const { sync, syncing } = useSync();
  const { width } = useWindowDimensions();
  const desktop = isDesktop(width);
  if (state.status === "loading") return <Loading />;
  if (onboarding.status === "checking") return <Loading />;
  if (onboarding.status === "pending") return <Redirect href="/(onboarding)/welcome" />;
  if (onboarding.status === "offline") {
    return (
      <Screen>
        <Title>{t("web.offlineTitle")}</Title>
        <Body muted>{t("web.offlineBody")}</Body>
        <Button label={t("web.retry")} onPress={sync} busy={syncing} />
      </Screen>
    );
  }
  return (
    <GuestFrame>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          // En escritorio el menú va a la izquierda, como en cualquier app web de finanzas.
          tabBarPosition: desktop ? "left" : "bottom",
          tabBarVariant: desktop ? "material" : "uikit",
          tabBarLabelPosition: desktop ? "beside-icon" : "below-icon",
          tabBarLabelStyle: { fontWeight: "600" },
          tabBarStyle: desktop
            ? { backgroundColor: colors.surface, borderRightColor: colors.border, minWidth: 200 }
            : {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                height: 64,
                paddingTop: 6,
                paddingBottom: 8,
              },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: t("tabs.summary"), tabBarIcon: icon("summary") }}
        />
        <Tabs.Screen
          name="transactions"
          options={{ title: t("tabs.transactions"), tabBarIcon: icon("transactions") }}
        />
        <Tabs.Screen
          name="reports"
          options={{ title: t("tabs.reports"), tabBarIcon: icon("reports") }}
        />
        <Tabs.Screen
          name="budgets"
          options={{ title: t("tabs.budgets"), tabBarIcon: icon("budgets") }}
        />
        <Tabs.Screen
          name="settings"
          options={{ title: t("tabs.settings"), tabBarIcon: icon("settings") }}
        />
      </Tabs>
    </GuestFrame>
  );
}
