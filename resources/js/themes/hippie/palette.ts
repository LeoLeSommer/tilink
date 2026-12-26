import type { NeutralColors } from "@/themes/themeTypes";

export const HIPPIE_COLORS = {
  pink: "#FF2E88",
  orange: "#FF8A1E",
  lime: "#B6D93C",
  teal: "#2ED3C6",
  purple: "#8E44AD",
  yellow: "#FFD23F",
  red: "#F2415A",
  ink: "#3B2412",
  cream: "#FFF6DC",
} as const;

export type HippieScheme = readonly [
  outer: string,
  inner: string,
  core: string,
];

export const HIPPIE_SCHEMES = {
  candy: [HIPPIE_COLORS.pink, HIPPIE_COLORS.lime, HIPPIE_COLORS.teal],
  sunset: [HIPPIE_COLORS.orange, HIPPIE_COLORS.teal, HIPPIE_COLORS.purple],
  lagoon: [HIPPIE_COLORS.teal, HIPPIE_COLORS.pink, HIPPIE_COLORS.yellow],
  sunburst: [HIPPIE_COLORS.yellow, HIPPIE_COLORS.pink, HIPPIE_COLORS.purple],
  meadow: [HIPPIE_COLORS.lime, HIPPIE_COLORS.purple, HIPPIE_COLORS.orange],
  grape: [HIPPIE_COLORS.purple, HIPPIE_COLORS.yellow, HIPPIE_COLORS.lime],
  tangerine: [HIPPIE_COLORS.orange, HIPPIE_COLORS.pink, HIPPIE_COLORS.lime],
  cherry: [HIPPIE_COLORS.red, HIPPIE_COLORS.yellow, HIPPIE_COLORS.teal],
  sunny: [HIPPIE_COLORS.pink, HIPPIE_COLORS.yellow, HIPPIE_COLORS.orange],
  citrus: [HIPPIE_COLORS.teal, HIPPIE_COLORS.yellow, HIPPIE_COLORS.pink],
} as const satisfies Record<string, HippieScheme>;

export type HippieSchemeId = keyof typeof HIPPIE_SCHEMES;

export const HIPPIE_NEUTRALS = {
  background: "#F4EDDA",
  foreground: "#3C3225",
  card: "#FBF5E6",
  muted: "#ECE2C8",
  mutedForeground: "#5E513F",
  border: "#DFD1B2",
  destructive: "#A9564E",
  shadow: "#3C3225",
} as const satisfies NeutralColors;
