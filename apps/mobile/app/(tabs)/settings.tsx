import Constants from "expo-constants";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView } from "react-native";
import { assistantEnabled, setAssistantEnabled } from "../../src/assistant/settings";
import { useSession } from "../../src/auth/session";
import { forgetEntitlements } from "../../src/billing/entitlements";
import { useEntitlements } from "../../src/billing/use-entitlements";
import { notificationReader } from "../../src/capture/reader";
import { Body, Button, Screen, Section, Toggle } from "../../src/components/ui";
import { apiUrl, e2eMode } from "../../src/config";
import { useLocalDatabase } from "../../src/data/provider";
import { useDiscreet } from "../../src/display/discreet";
import { useI18n } from "../../src/i18n/i18n";
import { useAppLock } from "../../src/lock/app-lock";
import { lockStore } from "../../src/lock/lock-store";
import { PinSetup } from "../../src/lock/pin-setup";
import { pushTokenSource } from "../../src/notifications/push-token";
import {
  createDeviceClient,
  forgetDevice,
  setWeeklySummary,
  type WeeklyResult,
  weeklyEnabled,
} from "../../src/notifications/weekly";
import { removeSampleData } from "../../src/onboarding/onboarding";
import { useCardReminders } from "../../src/reminders/use-card-reminders";
import { useDeviceSecurity } from "../../src/security/use-device-security";
import { syncLine as describeSync } from "../../src/sync/text";
import { useSync } from "../../src/sync/use-sync";
import { useTelemetry } from "../../src/telemetry/use-telemetry";
import { useCoach } from "../../src/tutorial/coach";
import { restartTutorial } from "../../src/tutorial/tutorial";
import { TipCard } from "../../src/tutorial/tutorial-cards";

const devices = createDeviceClient(apiUrl);

export default function Settings() {
  const { t, locale } = useI18n();
  const startTour = useCoach().start;
  const { signOut, state: session } = useSession();
  const security = useDeviceSecurity();
  const telemetry = useTelemetry();
  const { entitlements } = useEntitlements();
  const sync = useSync();
  const syncLine = describeSync(t, locale, sync);
  const { discreet, setDiscreet } = useDiscreet();
  const lock = useAppLock();
  const database = useLocalDatabase();
  const [busy, setBusy] = useState(false);
  const [settingPin, setSettingPin] = useState(false);
  const reminders = useCardReminders();
  const [reminderError, setReminderError] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [weekly, setWeekly] = useState(false);
  const [weeklyBusy, setWeeklyBusy] = useState(false);
  const [weeklyNote, setWeeklyNote] = useState<WeeklyResult | null>(null);
  const [tutorialNote, setTutorialNote] = useState(false);
  const db = database.status === "ready" ? database.db : null;

  useFocusEffect(
    useCallback(() => {
      if (!db) return;
      void assistantEnabled(db).then(setAssistant);
      void weeklyEnabled(db).then(setWeekly);
    }, [db]),
  );

  return (
    <Screen title={t("tabs.settings")}>
      <ScrollView contentContainerStyle={{ gap: 16 }} keyboardShouldPersistTaps="handled">
        <TipCard db={db} tip="settings" />

        <Section label={t("settings.section.privacy")}>
          <Toggle label={t("settings.discreet")} value={discreet} onChange={setDiscreet} />
          {security.available ? (
            <Toggle
              label={t("security.screenshots")}
              value={security.screenshotsAllowed}
              onChange={security.setScreenshotsAllowed}
            />
          ) : null}
          {db && !e2eMode ? (
            <>
              <Toggle
                label={t("telemetry.setting")}
                value={telemetry.enabled}
                onChange={telemetry.setEnabled}
              />
              <Body muted>{t("telemetry.help")}</Body>
            </>
          ) : null}
          {lockStore.available ? (
            <>
              <Body muted>
                {t(lock.status === "off" ? "settings.lock.off" : "settings.lock.on")}
              </Body>
              {lock.status === "off" && !settingPin ? (
                <Button
                  label={t("settings.lock.enable")}
                  variant="plain"
                  onPress={() => setSettingPin(true)}
                />
              ) : null}
              {settingPin ? (
                <PinSetup
                  submitLabel={t("settings.lock.save")}
                  onDone={() => setSettingPin(false)}
                />
              ) : null}
              {lock.status === "unlocked" ? (
                <Button
                  label={t("settings.lock.disable")}
                  variant="plain"
                  onPress={() => void lock.disable()}
                />
              ) : null}
            </>
          ) : null}
        </Section>

        {db || reminders.available ? (
          <Section label={t("settings.section.assistant")}>
            {db ? (
              <Toggle
                label={t("assistant.setting")}
                value={assistant}
                onChange={(on) => {
                  // Encenderlo pasa por la explicación de qué datos usa; apagarlo es inmediato.
                  if (on) {
                    router.push("/assistant");
                    return;
                  }
                  setAssistant(false);
                  void setAssistantEnabled(db, false);
                }}
              />
            ) : null}
            {db && assistant ? (
              <Button
                label={t("assistant.open")}
                variant="plain"
                onPress={() => router.push("/assistant")}
              />
            ) : null}
            {db && pushTokenSource.available && session.status === "signedIn" ? (
              <Toggle
                label={t("notifications.weekly")}
                value={weekly}
                onChange={(on) => {
                  if (weeklyBusy) return;
                  setWeeklyBusy(true);
                  setWeeklyNote(null);
                  void setWeeklySummary(
                    db,
                    { source: pushTokenSource, client: devices, session: session.token },
                    on,
                  )
                    .then((result) => {
                      if (result === "on" || result === "off") setWeekly(result === "on");
                      else setWeeklyNote(result);
                    })
                    .finally(() => setWeeklyBusy(false));
                }}
              />
            ) : null}
            {weeklyNote ? (
              <Body tone="error">
                {t(weeklyNote === "denied" ? "notifications.denied" : "notifications.offline")}
              </Body>
            ) : null}
            {reminders.available ? (
              <Toggle
                label={t("card.reminders")}
                value={reminders.enabled}
                onChange={(on) => void reminders.setEnabled(on).then((ok) => setReminderError(!ok))}
              />
            ) : null}
            {reminderError ? <Body tone="error">{t("card.reminders.denied")}</Body> : null}
          </Section>
        ) : null}

        {database.status === "ready" ? (
          <Section label={t("settings.section.data")}>
            <Body muted>{syncLine}</Body>
            <Button label={t("sync.now")} variant="plain" busy={sync.syncing} onPress={sync.sync} />
            <Button
              label={t("backup.manage")}
              variant="plain"
              onPress={() => router.push("/backup")}
            />
            <Button
              label={t("import.manage")}
              variant="plain"
              onPress={() => router.push("/import")}
            />
            {notificationReader ? (
              <Button
                label={t("capture.manage")}
                variant="plain"
                onPress={() => router.push("/capture")}
              />
            ) : null}
            <Button
              label={t("recurring.manage")}
              variant="plain"
              onPress={() => router.push("/recurring")}
            />
            <Button
              label={t("categories.manage")}
              variant="plain"
              onPress={() => router.push("/categories")}
            />
            <Button
              label={t("settings.sample.remove")}
              variant="plain"
              onPress={() => void removeSampleData(database.db)}
            />
          </Section>
        ) : null}

        <Section label={t("settings.section.tools")}>
          <Button
            label={t("settings.debts")}
            variant="plain"
            onPress={() => router.push("/debts")}
          />
          <Button
            label={t("settings.taxes")}
            variant="plain"
            onPress={() => router.push("/taxes")}
          />
          <Button
            label={t("settings.investments")}
            variant="plain"
            onPress={() => router.push("/investments")}
          />
        </Section>

        <Section label={t("settings.section.account")}>
          <Body muted>{t("settings.plan", { plan: t(`plan.${entitlements.plan}`) })}</Body>
          <Button
            label={t("settings.plans")}
            variant="plain"
            onPress={() => router.push("/premium")}
          />
          <Button
            label={t("settings.feedback")}
            variant="plain"
            onPress={() => router.push("/feedback")}
          />
          {db ? (
            <Button
              label={t("tutorial.restart")}
              variant="plain"
              onPress={() =>
                void restartTutorial(db).then(
                  () => {
                    setTutorialNote(true);
                    // El recorrido va sobre el Resumen: se vuelve a él y arranca ahí.
                    router.navigate("/(tabs)");
                    setTimeout(startTour, 300);
                  },
                  () => undefined,
                )
              }
            />
          ) : null}
          {tutorialNote ? <Body muted>{t("tutorial.restarted")}</Body> : null}
          <Button
            label={t("settings.deleteAccount")}
            variant="plain"
            onPress={() => router.push("/account/delete")}
          />
        </Section>

        <Button
          label={t("settings.signOut")}
          busy={busy}
          onPress={() => {
            setBusy(true);
            // Que el teléfono no siga recibiendo resúmenes de esta cuenta.
            const forget =
              db && session.status === "signedIn"
                ? Promise.all([
                    forgetDevice(db, devices, session.token).catch(() => undefined),
                    forgetEntitlements(db).catch(() => undefined),
                  ])
                : Promise.resolve();
            void forget.then(() => signOut());
          }}
        />
        <Body muted>
          {t("settings.version", { version: Constants.expoConfig?.version ?? "?" })}
        </Body>
      </ScrollView>
    </Screen>
  );
}
