import { hexToRgb } from "@/themes/themeColor";
import type { NeutralColors, ThemeMode } from "@/themes/themeTypes";

export type BeachPalette = {
  primary: string;
  neutrals: NeutralColors;
};

export type BeachSceneColors = {
  deep: string;
  shallow: string;
  foam: string;
  sand: string;
  wet: string;
};

export const BEACH_LIGHT = {
  primary: "#0F7C80",
  neutrals: {
    background: "#FBF2E7",
    foreground: "#362A24",
    card: "#FFFBF5",
    muted: "#F3E3D2",
    mutedForeground: "#725E51",
    border: "#E6D3BF",
    destructive: "#B4554B",
    shadow: "#362A24",
  },
} as const satisfies BeachPalette;

export const BEACH_DARK = {
  primary: "#5BCBC3",
  neutrals: {
    background: "#0F1E22",
    foreground: "#F5EAD9",
    card: "#17292E",
    muted: "#1F353B",
    mutedForeground: "#9DB0AE",
    border: "#2B454B",
    destructive: "#D98377",
    shadow: "#000000",
  },
} as const satisfies BeachPalette;

// Six card accents per mode, matching the [data-accent] blocks in theme.css.
export const BEACH_ACCENTS = {
  light: ["#E05A4A", "#1BA79F", "#C79A4B", "#D9738F", "#4E8A5B", "#2C5E8A"],
  dark: ["#F08577", "#5BCBC3", "#E3BF7A", "#EE9AAF", "#7EB68B", "#6FA0CC"],
} as const satisfies Record<ThemeMode, readonly string[]>;

export const BEACH_SCENE_COLORS = {
  light: {
    deep: "#5BCBC3",
    shallow: "#B9D8CD",
    foam: "#E8DCE2",
    sand: "#DECAC0",
    wet: "#D0B0B2",
  },
  dark: {
    deep: "#2F8C92",
    shallow: "#19434A",
    foam: "#C9DDD8",
    sand: "#16282C",
    wet: "#0D1A1E",
  },
} as const satisfies Record<ThemeMode, BeachSceneColors>;

export const BEACH_PREVIEW_CARD = {
  light: {
    surface: "rgba(255, 251, 246, 0.62)",
    boxShadow:
      "0 6px 18px rgba(110, 70, 60, 0.18), 0 0 0 1px rgba(255, 255, 255, 0.78)",
  },
  dark: {
    surface: "rgba(15, 30, 34, 0.62)",
    boxShadow:
      "0 6px 18px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.14)",
  },
} as const satisfies Record<ThemeMode, { surface: string; boxShadow: string }>;

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Static picker preview: sea band, foam line and damp sand, pure CSS gradients.
export function beachPreviewBackdrop(mode: ThemeMode): string {
  const scene = BEACH_SCENE_COLORS[mode];
  const foam =
    mode === "dark" ? rgba(scene.foam, 0.85) : rgba(scene.foam, 0.92);

  return [
    `linear-gradient(180deg, ${scene.deep} 0%, ${scene.shallow} 28%, ${scene.foam} 37%, ${scene.wet} 42%, ${scene.sand} 48%, ${scene.sand} 100%)`,
    `radial-gradient(58% 22% at 52% 36%, ${foam}, transparent 72%)`,
  ].join(", ");
}

export function toUnitRgb(hex: string): [number, number, number] {
  const { r, g, b } = hexToRgb(hex);

  return [r / 255, g / 255, b / 255];
}
