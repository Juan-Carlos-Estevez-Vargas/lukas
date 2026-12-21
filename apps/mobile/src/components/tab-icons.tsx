import Svg, { Path } from "react-native-svg";

export type TabIconName = "summary" | "transactions" | "reports" | "budgets" | "settings";

/** Trazos de 24×24, línea de 2 px: dibujos propios y simples para la barra de pestañas. */
const PATHS: Record<TabIconName, readonly string[]> = {
  summary: ["M3 11.5 12 4l9 7.5", "M5.5 9.5V20h13V9.5", "M10 20v-5h4v5"],
  transactions: ["M4 7h12", "M13 4l3 3-3 3", "M20 17H8", "M11 14l-3 3 3 3"],
  reports: ["M4 20h16", "M7 16v-5", "M12 16V7", "M17 16v-8"],
  budgets: [
    "M4 7.5A2.5 2.5 0 0 1 6.5 5H18v4",
    "M4 7.5V17a2 2 0 0 0 2 2h14v-10H6.5A2.5 2.5 0 0 1 4 7.5Z",
    "M16 14h.01",
  ],
  settings: [
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    "M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  ],
};

export function TabIcon({
  name,
  color,
  size = 24,
}: {
  readonly name: TabIconName;
  readonly color: string;
  readonly size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      {PATHS[name].map((d) => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
