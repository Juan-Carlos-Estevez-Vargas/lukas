import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Body, Button, Screen, Title } from "../src/components/ui";
import { useLocalDatabase } from "../src/data/provider";
import type { MessageKey } from "../src/i18n/es";
import { useI18n } from "../src/i18n/i18n";
import { useTelemetry } from "../src/telemetry/use-telemetry";
import { useTheme } from "../src/theme/theme";
import { markTourSeen, TOUR_SLIDES, type TourSlide, tourPosition } from "../src/tutorial/tutorial";

/** Un símbolo grande por lámina, para ubicar a la persona de un vistazo. */
const SYMBOLS: Record<TourSlide, string> = {
  welcome: "👋",
  summary: "🏠",
  movements: "➕",
  budgets: "🎯",
  reports: "📊",
  assistant: "💬",
  privacy: "🔒",
};

/**
 * Recorrido guiado (FIN-414): siete láminas que presentan la app al terminar el onboarding. Se
 * puede saltar en cualquier momento y volver a ver desde Ajustes. Al cerrarlo queda marcado como
 * visto y la persona sigue con "Primeros pasos" en el Resumen.
 */
export default function Tour() {
  const { t } = useI18n();
  const { colors, space, radius } = useTheme();
  const telemetry = useTelemetry();
  const database = useLocalDatabase();
  const [index, setIndex] = useState(0);
  const position = tourPosition(index);
  const { slide } = position;

  const close = (skipped: boolean) => {
    telemetry.track("tour_finished", { skipped, slide });
    const done = database.status === "ready" ? markTourSeen(database.db) : Promise.resolve();
    void done
      .catch(() => undefined)
      .then(() => {
        if (router.canGoBack()) router.back();
        else router.replace("/(tabs)");
      });
  };

  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Body muted>
          {t("tour.progress", { index: position.index + 1, total: position.total })}
        </Body>
        {position.last ? null : (
          <Button label={t("tour.skip")} variant="plain" onPress={() => close(true)} />
        )}
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: space.lg }}>
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{ fontSize: 56, textAlign: "center" }}
        >
          {SYMBOLS[slide]}
        </Text>
        <Title>{t(`tour.${slide}.title` as MessageKey)}</Title>
        <Body>{t(`tour.${slide}.body` as MessageKey)}</Body>
        {position.last ? <Body muted>{t("tour.done")}</Body> : null}
      </ScrollView>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={{ flexDirection: "row", justifyContent: "center", gap: space.sm }}
      >
        {TOUR_SLIDES.map((s, i) => (
          <View
            key={s}
            style={{
              width: i === position.index ? 20 : 8,
              height: 8,
              borderRadius: radius.pill,
              backgroundColor: i === position.index ? colors.primary : colors.border,
            }}
          />
        ))}
      </View>
      <Button
        label={t(position.last ? "tour.start" : "tour.next")}
        onPress={() => (position.last ? close(false) : setIndex(position.index + 1))}
      />
      {position.first ? null : (
        <Button
          label={t("tour.back")}
          variant="plain"
          onPress={() => setIndex(position.index - 1)}
        />
      )}
    </Screen>
  );
}
