/** Escalas compartidas por ambos temas. Valores en puntos lógicos (React Native) o px (web). */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 18, pill: 999 } as const;
export const fontSize = { caption: 12, body: 15, title: 20, display: 32 } as const;
export const fontWeight = { regular: "400", medium: "500", bold: "700" } as const;

export interface ColorTokens {
  readonly background: string;
  readonly surface: string;
  readonly border: string;
  readonly text: string;
  readonly textMuted: string;
  readonly primary: string;
  readonly onPrimary: string;
  /** Ingresos y saldos a favor. */
  readonly income: string;
  /** Gastos y saldos en contra. */
  readonly expense: string;
  readonly warning: string;
  /** Franja superior de color (encabezados con el saldo). */
  readonly header: string;
  readonly onHeader: string;
  /** Texto secundario sobre `header`. */
  readonly onHeaderMuted: string;
}

export const light: ColorTokens = {
  background: "#EEF2F8",
  surface: "#FFFFFF",
  border: "#D8E0EB",
  text: "#121826",
  textMuted: "#4A5568",
  primary: "#1565C0",
  onPrimary: "#FFFFFF",
  income: "#1B7A3A",
  expense: "#C62828",
  warning: "#8A5A00",
  header: "#1565C0",
  onHeader: "#FFFFFF",
  onHeaderMuted: "#DCE9FB",
};

export const dark: ColorTokens = {
  background: "#0C1320",
  surface: "#152033",
  border: "#25344B",
  text: "#EAF0F8",
  textMuted: "#A2B3CA",
  primary: "#6AB7FF",
  onPrimary: "#06182B",
  income: "#6CCB7A",
  expense: "#FF9A94",
  warning: "#F5C451",
  header: "#123A6B",
  onHeader: "#FFFFFF",
  onHeaderMuted: "#C9DDF7",
};

export type ColorScheme = "light" | "dark";

export interface Theme {
  readonly scheme: ColorScheme;
  readonly colors: ColorTokens;
  readonly space: typeof space;
  readonly radius: typeof radius;
  readonly fontSize: typeof fontSize;
  readonly fontWeight: typeof fontWeight;
}

/** Tema según la preferencia del sistema; sin preferencia se usa el claro. */
export const themeFor = (scheme: ColorScheme | null | undefined): Theme => ({
  scheme: scheme === "dark" ? "dark" : "light",
  colors: scheme === "dark" ? dark : light,
  space,
  radius,
  fontSize,
  fontWeight,
});
