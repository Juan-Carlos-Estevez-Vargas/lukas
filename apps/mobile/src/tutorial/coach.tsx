import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Modal,
  Pressable,
  type StyleProp,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import { elevation } from "../components/ui";
import { useLocalDatabase } from "../data/provider";
import type { MessageKey } from "../i18n/es";
import { useI18n } from "../i18n/i18n";
import { useTelemetry } from "../telemetry/use-telemetry";
import { useTheme } from "../theme/theme";
import { markTourSeen, TOUR_TARGETS, tourPosition } from "./tutorial";

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface Measurable {
  measureInWindow(callback: (x: number, y: number, width: number, height: number) => void): void;
}

interface Coach {
  /** Abre el recorrido desde el primer paso. */
  start(): void;
  readonly active: boolean;
  register(id: string, node: Measurable | null): void;
}

const CoachContext = createContext<Coach | null>(null);

/** Margen alrededor de lo resaltado, para que no quede pegado al borde. */
const PAD = 6;
const BUBBLE_MAX = 360;

const measure = (node: Measurable | undefined): Promise<Box | null> =>
  new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) =>
      resolve(width > 0 && height > 0 ? { x, y, width, height } : null),
    );
  });

/**
 * Recorrido guiado sobre la app real (FIN-416): oscurece la pantalla, deja a la vista la parte de
 * la que se habla y explica qué hace en una burbuja. Se puede saltar en cualquier paso y volver a
 * ver desde Ajustes.
 */
export function CoachProvider({ children }: { readonly children: ReactNode }) {
  const targets = useRef(new Map<string, Measurable>());
  const [index, setIndex] = useState<number | null>(null);

  const register = useCallback((id: string, node: Measurable | null) => {
    if (node) targets.current.set(id, node);
    else targets.current.delete(id);
  }, []);
  const start = useCallback(() => setIndex(0), []);

  const value = useMemo<Coach>(
    () => ({ start, active: index !== null, register }),
    [start, index, register],
  );

  return (
    <CoachContext.Provider value={value}>
      {children}
      {index !== null ? (
        <CoachOverlay
          index={index}
          find={(id) => targets.current.get(id)}
          onStep={setIndex}
          onClose={() => setIndex(null)}
        />
      ) : null}
    </CoachContext.Provider>
  );
}

export function useCoach(): Coach {
  const coach = useContext(CoachContext);
  if (!coach) throw new Error("useCoach fuera de CoachProvider");
  return coach;
}

/** Marca una parte de la pantalla para que el recorrido la pueda resaltar. */
export function TourTarget({
  id,
  children,
  style,
}: {
  readonly id: string;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}) {
  const coach = useContext(CoachContext);
  const register = coach?.register;
  const ref = useCallback(
    (node: Measurable | null) => {
      register?.(id, node);
    },
    [id, register],
  );
  useEffect(() => () => register?.(id, null), [id, register]);
  return (
    <View ref={ref} collapsable={false} style={style}>
      {children}
    </View>
  );
}

function CoachOverlay({
  index,
  find,
  onStep,
  onClose,
}: {
  readonly index: number;
  readonly find: (id: string) => Measurable | undefined;
  readonly onStep: (index: number) => void;
  readonly onClose: () => void;
}) {
  const { t } = useI18n();
  const { colors, space, radius, fontSize, fontWeight } = useTheme();
  const { width, height } = useWindowDimensions();
  const telemetry = useTelemetry();
  const database = useLocalDatabase();
  const position = tourPosition(index);
  const { slide } = position;
  const [box, setBox] = useState<Box | null>(null);

  useEffect(() => {
    let active = true;
    const id = TOUR_TARGETS[slide];
    setBox(null);
    // Se mide en el siguiente cuadro: la pantalla de atrás puede estar terminando de acomodarse.
    const timer = setTimeout(() => {
      void measure(id ? find(id) : undefined).then((b) => {
        if (active) setBox(b);
      });
    }, 60);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [slide, find]);

  const close = (skipped: boolean) => {
    telemetry.track("tour_finished", { skipped, slide });
    if (database.status === "ready") void markTourSeen(database.db).catch(() => undefined);
    onClose();
  };

  const hole = box
    ? {
        x: Math.max(0, box.x - PAD),
        y: Math.max(0, box.y - PAD),
        width: box.width + PAD * 2,
        height: box.height + PAD * 2,
      }
    : null;
  const dim = "rgba(6, 16, 34, 0.72)";
  const bubbleWidth = Math.min(BUBBLE_MAX, width - space.lg * 2);
  // La burbuja va debajo de lo resaltado si cabe; si no, encima. Sin resaltado, centrada.
  const below = hole ? hole.y + hole.height + 220 < height : true;
  const bubbleTop = hole
    ? below
      ? hole.y + hole.height + space.md
      : undefined
    : Math.max(space.xl, height / 2 - 140);
  const bubbleBottom = hole && !below ? height - hole.y + space.md : undefined;
  const bubbleLeft = hole
    ? Math.min(
        Math.max(space.lg, hole.x + hole.width / 2 - bubbleWidth / 2),
        width - bubbleWidth - space.lg,
      )
    : (width - bubbleWidth) / 2;

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => close(true)}>
      <View style={{ flex: 1 }} accessibilityViewIsModal>
        {hole ? (
          <>
            <View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 0,
                height: hole.y,
                backgroundColor: dim,
              }}
            />
            <View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: hole.y + hole.height,
                bottom: 0,
                backgroundColor: dim,
              }}
            />
            <View
              style={{
                position: "absolute",
                left: 0,
                width: hole.x,
                top: hole.y,
                height: hole.height,
                backgroundColor: dim,
              }}
            />
            <View
              style={{
                position: "absolute",
                left: hole.x + hole.width,
                right: 0,
                top: hole.y,
                height: hole.height,
                backgroundColor: dim,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: hole.x,
                top: hole.y,
                width: hole.width,
                height: hole.height,
                borderRadius: radius.lg,
                borderWidth: 2,
                borderColor: "#FFFFFF",
              }}
            />
          </>
        ) : (
          <View style={{ position: "absolute", inset: 0, backgroundColor: dim }} />
        )}

        <View
          testID="coach-bubble"
          style={{
            position: "absolute",
            left: bubbleLeft,
            top: bubbleTop,
            bottom: bubbleBottom,
            width: bubbleWidth,
            gap: space.sm,
            padding: space.lg,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            ...elevation(3),
          }}
        >
          <View
            style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
          >
            <Text
              style={{
                color: colors.primary,
                fontSize: fontSize.caption,
                fontWeight: fontWeight.bold,
              }}
            >
              {t("tour.progress", { index: position.index + 1, total: position.total })}
            </Text>
            {position.last ? null : (
              <Pressable accessibilityRole="button" hitSlop={12} onPress={() => close(true)}>
                <Text style={{ color: colors.textMuted, fontSize: fontSize.caption }}>
                  {t("tour.skip")}
                </Text>
              </Pressable>
            )}
          </View>
          <Text
            accessibilityRole="header"
            style={{ color: colors.text, fontSize: fontSize.title, fontWeight: fontWeight.bold }}
          >
            {t(`tour.${slide}.title` as MessageKey)}
          </Text>
          <Text
            style={{
              color: colors.textMuted,
              fontSize: fontSize.body,
              lineHeight: fontSize.body * 1.45,
            }}
          >
            {t(`tour.${slide}.body` as MessageKey)}
          </Text>
          {position.last ? (
            <Text style={{ color: colors.textMuted, fontSize: fontSize.caption }}>
              {t("tour.done")}
            </Text>
          ) : null}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              gap: space.sm,
              marginTop: space.xs,
            }}
          >
            {position.first ? null : (
              <Pressable
                accessibilityRole="button"
                onPress={() => onStep(position.index - 1)}
                style={{ minHeight: 44, paddingHorizontal: space.md, justifyContent: "center" }}
              >
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: fontSize.body,
                    fontWeight: fontWeight.medium,
                  }}
                >
                  {t("tour.back")}
                </Text>
              </Pressable>
            )}
            <Pressable
              testID="coach-next"
              accessibilityRole="button"
              onPress={() => (position.last ? close(false) : onStep(position.index + 1))}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: space.lg,
                justifyContent: "center",
                borderRadius: radius.md,
                backgroundColor: colors.primary,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  color: colors.onPrimary,
                  fontSize: fontSize.body,
                  fontWeight: fontWeight.bold,
                }}
              >
                {t(position.last ? "tour.start" : "tour.next")}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
