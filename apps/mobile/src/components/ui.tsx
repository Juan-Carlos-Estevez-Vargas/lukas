import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  Switch,
  Text,
  TextInput,
  type TextInputProps,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CONTENT_MAX_WIDTH, isDesktop } from "../display/layout";
import { useTheme } from "../theme/theme";

export function Screen({
  children,
  title,
}: {
  readonly children: ReactNode;
  /** Con título, la pantalla lleva el encabezado azul de las pestañas principales. */
  readonly title?: string;
}) {
  const { colors, space, radius, fontWeight } = useTheme();
  const { width } = useWindowDimensions();
  // En escritorio el contenido va centrado y con ancho de lectura.
  const desktop = isDesktop(width)
    ? { width: "100%" as const, maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" as const }
    : null;
  if (!title) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[{ flex: 1, padding: space.lg, gap: space.md }, desktop]}>{children}</View>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.header }}>
      <View
        style={{
          backgroundColor: colors.header,
          paddingTop: space.md,
          paddingBottom: space.lg,
          borderBottomLeftRadius: radius.lg + 6,
          borderBottomRightRadius: radius.lg + 6,
        }}
      >
        <Text
          accessibilityRole="header"
          style={[
            {
              color: colors.onHeader,
              fontSize: 26,
              fontWeight: fontWeight.bold,
              letterSpacing: -0.3,
            },
            { paddingHorizontal: space.lg },
            desktop,
          ]}
        >
          {title}
        </Text>
      </View>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[{ flex: 1, padding: space.lg, gap: space.md }, desktop]}>{children}</View>
      </View>
    </SafeAreaView>
  );
}

export function Title({ children }: { readonly children: ReactNode }) {
  const { colors, fontSize, fontWeight } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: colors.text,
        fontSize: fontSize.display - 4,
        fontWeight: fontWeight.bold,
        letterSpacing: -0.3,
      }}
    >
      {children}
    </Text>
  );
}

export function Body({
  children,
  muted = false,
  tone,
}: {
  readonly children: ReactNode;
  readonly muted?: boolean;
  readonly tone?: "error";
}) {
  const { colors, fontSize } = useTheme();
  const color = tone === "error" ? colors.expense : muted ? colors.textMuted : colors.text;
  return (
    <Text
      accessibilityLiveRegion={tone === "error" ? "polite" : "none"}
      style={{ color, fontSize: fontSize.body, lineHeight: fontSize.body * 1.4 }}
    >
      {children}
    </Text>
  );
}

export function Button({
  label,
  onPress,
  busy = false,
  variant = "primary",
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly busy?: boolean;
  readonly variant?: "primary" | "plain";
}) {
  const { colors, space, radius, fontSize, fontWeight } = useTheme();
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
        backgroundColor: primary ? colors.primary : "transparent",
        opacity: pressed ? 0.85 : 1,
        ...(primary ? elevation(2) : null),
      })}
    >
      {busy ? (
        <ActivityIndicator color={primary ? colors.onPrimary : colors.primary} />
      ) : (
        <Text
          style={{
            color: primary ? colors.onPrimary : colors.primary,
            fontSize: fontSize.body,
            fontWeight: primary ? fontWeight.bold : fontWeight.medium,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({ label, style, ...input }: { readonly label: string } & TextInputProps) {
  const { colors, space, radius, fontSize } = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <Text style={{ color: colors.textMuted, fontSize: fontSize.caption }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={[
          {
            minHeight: 48,
            paddingHorizontal: space.md,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            color: colors.text,
            fontSize: fontSize.body,
          },
          style,
        ]}
        {...input}
      />
    </View>
  );
}

/** Sombra suave y pareja en Android, iOS y web. */
export const elevation = (level: 1 | 2 | 3) => ({
  shadowColor: "#0B1F3A",
  shadowOpacity: 0.06 + level * 0.02,
  shadowRadius: 4 + level * 4,
  shadowOffset: { width: 0, height: level * 2 },
  elevation: level * 2,
});

/** Tarjeta blanca con esquinas redondeadas: la unidad visual de todas las pantallas. */
export function Surface({
  children,
  padded = true,
  testID,
}: {
  readonly children: ReactNode;
  readonly padded?: boolean;
  readonly testID?: string;
}) {
  const { colors, space, radius } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        gap: space.sm,
        padding: padded ? space.lg : 0,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        overflow: padded ? "visible" : "hidden",
        ...elevation(1),
      }}
    >
      {children}
    </View>
  );
}

/** Círculo de color con la inicial, para cuentas y categorías. */
export function Avatar({
  label,
  color,
  size = 40,
}: {
  readonly label: string;
  readonly color: string;
  readonly size?: number;
}) {
  const { fontWeight } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#FFFFFF", fontSize: size * 0.42, fontWeight: fontWeight.bold }}>
        {label.trim().charAt(0).toUpperCase() || "·"}
      </Text>
    </View>
  );
}

/** Colores de los avatares: se elige uno fijo por nombre para que no cambie entre visitas. */
export const AVATAR_COLORS = [
  "#1E88E5",
  "#43A047",
  "#F4511E",
  "#8E24AA",
  "#00897B",
  "#FB8C00",
  "#3949AB",
  "#D81B60",
  "#6D4C41",
  "#00ACC1",
] as const;

export const avatarColor = (key: string): string => {
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? "#1E88E5";
};

export function Loading() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.background,
      }}
    >
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

/** Fila con interruptor: el texto completo es la etiqueta accesible. */
export function Toggle({
  label,
  value,
  onChange,
  testID,
}: {
  readonly label: string;
  readonly value: boolean;
  readonly onChange: (value: boolean) => void;
  readonly testID?: string;
}) {
  const { colors, space, fontSize } = useTheme();
  return (
    <View style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: space.md }}>
      <Text style={{ flex: 1, color: colors.text, fontSize: fontSize.body }}>{label}</Text>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.border }}
      />
    </View>
  );
}

/** Opción seleccionable (radio). */
export function Choice({
  label,
  selected,
  onPress,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
}) {
  const { colors, space, radius, fontSize, fontWeight } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{
        minHeight: 48,
        justifyContent: "center",
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: colors.surface,
      }}
    >
      <Text
        style={{
          color: colors.text,
          fontSize: fontSize.body,
          fontWeight: selected ? fontWeight.medium : fontWeight.regular,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** La etiqueta pequeña que encabeza un grupo de tarjetas. */
export function SectionLabel({ children }: { readonly children: string }) {
  const { colors, fontSize, fontWeight, space } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: colors.textMuted,
        fontSize: fontSize.caption + 1,
        fontWeight: fontWeight.bold,
        letterSpacing: 0.4,
        paddingHorizontal: space.xs,
      }}
    >
      {children.toUpperCase()}
    </Text>
  );
}

/** Un grupo con nombre: la etiqueta encima y el contenido en una tarjeta blanca. */
export function Section({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  const { space } = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      <SectionLabel>{label}</SectionLabel>
      <Surface>{children}</Surface>
    </View>
  );
}
