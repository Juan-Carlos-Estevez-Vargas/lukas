import { type Account, Money, type RateTable } from "@lukas/domain";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { civilDate } from "../../src/accounts/credit-card";
import { groupAccounts } from "../../src/accounts/templates";
import { pendingCount } from "../../src/capture/ingest";
import { useCaptureVersion } from "../../src/capture/use-capture";
import { Fab } from "../../src/components/quick";
import {
  Avatar,
  avatarColor,
  Body,
  elevation,
  Screen,
  Surface,
  Title,
  Toggle,
} from "../../src/components/ui";
import { e2eMode } from "../../src/config";
import { sqliteAccounts } from "../../src/data/ledger-sqlite";
import { useLocalDatabase } from "../../src/data/provider";
import { useDiscreet } from "../../src/display/discreet";
import { CONTENT_MAX_WIDTH, isDesktop } from "../../src/display/layout";
import { formatCivilDate } from "../../src/format/date";
import { formatMoney } from "../../src/format/money";
import {
  type CategorySpend,
  type MonthAvailable,
  monthAvailable,
  type NetWorth,
  netWorthOf,
  topCategories,
  type UpcomingPayment,
  upcomingPayments,
} from "../../src/home/home";
import {
  AvailableCard,
  InboxCard,
  ProjectionAlertCard,
  TopCategoriesCard,
  UpcomingCard,
} from "../../src/home/home-cards";
import type { MessageKey } from "../../src/i18n/es";
import { useI18n } from "../../src/i18n/i18n";
import { InsightsCard } from "../../src/insights/insights-card";
import { useAppLock } from "../../src/lock/app-lock";
import { type AccountProjection, atRisk, projectAccounts } from "../../src/projection/projection";
import { ratesClient } from "../../src/rates/client";
import { copRates, refreshRates, type StoredRate } from "../../src/rates/rates";
import { parseCivil } from "../../src/recurring/recurring";
import { useRecurring } from "../../src/recurring/use-recurring";
import { useDeviceSecurity } from "../../src/security/use-device-security";
import { useSync } from "../../src/sync/use-sync";
import { useTheme } from "../../src/theme/theme";
import { TourTarget, useCoach } from "../../src/tutorial/coach";
import { shouldShowTour } from "../../src/tutorial/tutorial";
import { FirstStepsCard, TipCard } from "../../src/tutorial/tutorial-cards";
import { updateWidgets } from "../../src/widgets/bridge";
import { availableSnapshot } from "../../src/widgets/snapshot";

interface Row {
  readonly account: Account;
  readonly balance: Money;
}

export default function Summary() {
  const { t, locale } = useI18n();
  const { colors, space, radius, fontSize, fontWeight } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = isDesktop(width)
    ? { width: "100%" as const, maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" as const }
    : null;
  const rooted = useDeviceSecurity().rootSignals.length > 0;
  const { discreet } = useDiscreet();
  const database = useLocalDatabase();
  const [rows, setRows] = useState<Row[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [available, setAvailable] = useState<MonthAvailable | null>(null);
  const [top, setTop] = useState<CategorySpend[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingPayment[]>([]);
  const [risky, setRisky] = useState<AccountProjection[]>([]);
  const [pending, setPending] = useState(0);
  // Cuenta las veces que se vuelve al Resumen: tras registrar un gasto los avisos se recalculan.
  const [loads, setLoads] = useState(0);
  const [worth, setWorth] = useState<NetWorth | null>(null);
  const [usd, setUsd] = useState<StoredRate | null>(null);
  const { version } = useRecurring();
  const { version: synced } = useSync();
  const captured = useCaptureVersion();
  const lock = useAppLock();
  // Los widgets se ven sin desbloquear: con PIN o modo discreto no muestran el monto.
  const hiddenOnWidget = discreet || lock.status !== "off";

  // La primera vez que se llega al Resumen se abre el recorrido guiado. En e2e no: los flujos de
  // Maestro esperan el Resumen directo.
  const db = database.status === "ready" ? database.db : null;
  const coach = useCoach();
  const startTour = coach.start;
  useEffect(() => {
    if (!db || e2eMode) return;
    let active = true;
    void shouldShowTour(db)
      .then((show) => {
        if (active && show) startTour();
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [db, startTour]);

  useEffect(() => {
    if (!available) return;
    const snapshot = availableSnapshot(available.available, {
      locale,
      hidden: hiddenOnWidget,
      label: t("widget.label"),
      hint: t(hiddenOnWidget ? "widget.hidden" : "widget.hint"),
    });
    void updateWidgets(snapshot, t("widget.quick")).catch(() => undefined);
  }, [available, hiddenOnWidget, locale, t]);

  useFocusEffect(
    useCallback(() => {
      // `version`, `synced` y `captured` cambian si llegan recurrentes, datos de otro dispositivo o
      // avisos del banco.
      if (database.status !== "ready" || version < 0 || synced < 0 || captured < 0) return;
      const repo = sqliteAccounts(database.db);
      const today = civilDate(new Date());
      let active = true;
      const load = async () => {
        const rates = await copRates(database.db);
        const table: RateTable = rates.table;
        const available = await monthAvailable(database.db, today, "COP", table);
        const top = await topCategories(database.db, today, "COP", 3, table);
        const upcoming = await upcomingPayments(database.db, today);
        const risky = atRisk(await projectAccounts(database.db, today));
        const pending = await pendingCount(database.db);
        const accounts = await repo.list({ includeArchived: showArchived });
        const rows = await Promise.all(
          accounts.map(async (a) => ({ account: a, balance: await repo.balance(a) })),
        );
        if (!active) return;
        setAvailable(available);
        setTop(top);
        setUpcoming(upcoming);
        setRisky(risky);
        setPending(pending);
        setLoads((n) => n + 1);
        setRows(rows);
        setUsd(rates.usd);
        setWorth(
          netWorthOf(
            rows.map((r) => ({ balance: r.balance, archived: r.account.archivedAt !== null })),
            "COP",
            table,
          ),
        );
      };
      void (async () => {
        await load();
        // La TRM se pide en segundo plano; si llega una nueva, se recalcula con ella.
        const before = (await copRates(database.db)).usd?.day;
        await refreshRates(database.db, ratesClient, today, new Date());
        if ((await copRates(database.db)).usd?.day !== before) await load();
      })().catch(() => undefined);
      return () => {
        active = false;
      };
    }, [database, showArchived, version, synced, captured]),
  );

  if (database.status === "error") {
    return (
      <Screen>
        <Title>{t("tabs.summary")}</Title>
        <Body muted>{t("summary.unavailable")}</Body>
      </Screen>
    );
  }

  const fmt = (m: Money) => formatMoney(m, { locale, discreet });
  const hasUsd = rows.some((r) => r.account.currency === "USD" && !r.account.archivedAt);
  const usdDay = usd ? parseCivil(usd.day) : null;
  // La TRM es un dato público: se muestra aunque el modo discreto esté activo.
  const trmText = (rate: string) => {
    const parsed = Money.parse(rate, "COP");
    return parsed.ok ? formatMoney(parsed.value, { locale, alwaysShowCents: true }) : rate;
  };

  const accountRows = groupAccounts(rows);
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.header }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        <TourTarget id="home.header">
          <View
            style={{
              backgroundColor: colors.header,
              paddingHorizontal: space.lg,
              paddingTop: space.lg,
              paddingBottom: space.xxl + space.lg,
              gap: space.xs,
              borderBottomLeftRadius: radius.lg + 6,
              borderBottomRightRadius: radius.lg + 6,
            }}
          >
            <View style={[{ gap: space.xs }, desktop]}>
              <Text style={{ color: colors.onHeaderMuted, fontSize: fontSize.body }}>
                {t("summary.netWorth")}
              </Text>
              <Text
                testID="summary-networth"
                style={{
                  color: colors.onHeader,
                  fontSize: 34,
                  fontWeight: fontWeight.bold,
                  letterSpacing: -0.5,
                }}
              >
                {worth ? fmt(worth.total) : " "}
              </Text>
              {hasUsd && usd && usdDay ? (
                <Text style={{ color: colors.onHeaderMuted, fontSize: fontSize.caption }}>
                  {t("summary.trm", {
                    rate: trmText(usd.rate),
                    date: formatCivilDate(usdDay, locale),
                  })}
                </Text>
              ) : null}
              {worth && worth.missing.length > 0 ? (
                <Text style={{ color: colors.onHeaderMuted, fontSize: fontSize.caption }}>
                  {t("summary.noRate", { currencies: worth.missing.join(", ") })}
                </Text>
              ) : null}
            </View>
          </View>
        </TourTarget>

        <View
          style={[{ gap: space.md, paddingHorizontal: space.lg, marginTop: -space.xxl }, desktop]}
        >
          {rooted ? <Body tone="error">{t("security.rooted")}</Body> : null}
          {available ? <AvailableCard data={available} /> : null}
          <TourTarget id="home.assistant">
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/assistant")}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
                padding: space.md,
                borderRadius: radius.lg,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.9 : 1,
                ...elevation(1),
              })}
            >
              <Avatar label="?" color={colors.primary} size={36} />
              <Text
                style={{
                  flex: 1,
                  color: colors.text,
                  fontSize: fontSize.body,
                  fontWeight: fontWeight.medium,
                }}
              >
                {t("assistant.open")}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fontSize.title }}>›</Text>
            </Pressable>
          </TourTarget>
          {database.status === "ready" ? (
            <>
              <TipCard db={database.db} tip="summary" />
              <FirstStepsCard db={database.db} reload={version + synced + captured + loads} />
            </>
          ) : null}
          <InboxCard count={pending} onOpen={() => router.push("/inbox")} />
          {database.status === "ready" ? (
            <InsightsCard db={database.db} reload={version + synced + captured + loads} />
          ) : null}
          <ProjectionAlertCard
            data={risky}
            onOpen={(account) => router.push({ pathname: "/(tabs)/reports", params: { account } })}
          />

          <Surface padded={false}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingHorizontal: space.lg,
                paddingTop: space.lg,
                paddingBottom: space.xs,
              }}
            >
              <Text
                style={{ color: colors.text, fontSize: fontSize.body, fontWeight: fontWeight.bold }}
              >
                {t("summary.accounts")}
              </Text>
              <Pressable
                accessibilityRole="button"
                hitSlop={10}
                onPress={() => router.push("/accounts/new")}
              >
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: fontSize.body,
                    fontWeight: fontWeight.medium,
                  }}
                >
                  {t("accounts.add")}
                </Text>
              </Pressable>
            </View>
            {rows.length === 0 ? (
              <View style={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
                <Body muted>{t("summary.empty")}</Body>
              </View>
            ) : null}
            {accountRows.map(({ group, rows: items }) => (
              <View key={group}>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: fontSize.caption,
                    fontWeight: fontWeight.medium,
                    textTransform: "uppercase",
                    letterSpacing: 0.6,
                    paddingHorizontal: space.lg,
                    paddingTop: space.md,
                    paddingBottom: space.xs,
                  }}
                >
                  {t(`groups.${group}` as MessageKey)}
                </Text>
                {items.map((r) => (
                  <Pressable
                    key={r.account.id}
                    accessibilityRole="button"
                    onPress={() => router.push(`/accounts/${r.account.id}`)}
                    style={({ pressed }) => ({
                      minHeight: 56,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: space.md,
                      paddingHorizontal: space.lg,
                      paddingVertical: space.sm,
                      backgroundColor: pressed ? colors.background : "transparent",
                      opacity: r.account.archivedAt ? 0.6 : 1,
                    })}
                  >
                    <Avatar label={r.account.name} color={avatarColor(r.account.name)} />
                    <Text
                      numberOfLines={1}
                      style={{ flex: 1, color: colors.text, fontSize: fontSize.body }}
                    >
                      {r.account.name}
                    </Text>
                    <Text
                      style={{
                        color: r.balance.isNegative() ? colors.expense : colors.text,
                        fontSize: fontSize.body,
                        fontWeight: fontWeight.bold,
                      }}
                    >
                      {fmt(r.balance)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}
            <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
              <Toggle
                label={t("accounts.showArchived")}
                value={showArchived}
                onChange={setShowArchived}
              />
            </View>
          </Surface>

          <TopCategoriesCard data={top} />
          <UpcomingCard data={upcoming} />
        </View>
      </ScrollView>
      {rows.length > 0 ? (
        <TourTarget
          id="home.add"
          style={{
            position: "absolute",
            right: space.lg,
            bottom: space.lg,
            borderRadius: radius.pill,
          }}
        >
          <Fab inline label={t("movement.add")} onPress={() => router.push("/movement/new")} />
        </TourTarget>
      ) : null}
    </SafeAreaView>
  );
}
