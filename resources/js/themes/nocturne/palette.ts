import type { NeutralColors, ThemeMode } from "@/themes/themeTypes";

export type NocturnePalette = {
  primary: string;
  neutrals: NeutralColors;
};

export const NOCTURNE_LIGHT = {
  primary: "#8E2F44",
  neutrals: {
    background: "#F3EDE2",
    foreground: "#2A211B",
    card: "#FBF7EF",
    muted: "#E9E0D0",
    mutedForeground: "#66564A",
    border: "#D6C7B2",
    destructive: "#A83C32",
    shadow: "#3E2616",
  },
} as const satisfies NocturnePalette;

export const NOCTURNE_DARK = {
  primary: "#D4AE6A",
  neutrals: {
    background: "#15121B",
    foreground: "#F4EDE2",
    card: "#201B29",
    muted: "#2B2436",
    mutedForeground: "#B8AB9C",
    border: "#3B3248",
    destructive: "#E58B7E",
    shadow: "#000000",
  },
} as const satisfies NocturnePalette;

// Six card accents per mode, matching the [data-accent] blocks in theme.css.
export const NOCTURNE_ACCENTS = {
  light: ["#9E354B", "#8F6822", "#2E5C8F", "#3E6E5B", "#6A4B8E", "#A8582E"],
  dark: ["#E58596", "#DFB76C", "#86B6EA", "#86C7AE", "#BF9FE8", "#EC9E71"],
} as const satisfies Record<ThemeMode, readonly string[]>;

// Static picker preview backdrops: inline styles only, so previews render outside
// [data-theme="nocturne"] regardless of the currently active page theme.
export const NOCTURNE_PREVIEW_BACKDROP = {
  light: [
    "radial-gradient(70% 62% at 16% 8%, rgb(255 252 242 / 0.92) 0%, rgb(255 252 242 / 0) 70%)",
    "radial-gradient(62% 60% at 92% 90%, rgb(229 210 204 / 0.7) 0%, rgb(229 210 204 / 0) 72%)",
    "linear-gradient(165deg, #f7f1e6 0%, #efe4d0 100%)",
  ].join(", "),
  dark: [
    "radial-gradient(85% 72% at 50% 112%, rgb(234 164 80 / 0.3) 0%, rgb(234 164 80 / 0) 68%)",
    "radial-gradient(54% 54% at 12% 0%, rgb(126 156 220 / 0.14) 0%, rgb(126 156 220 / 0) 70%)",
    "linear-gradient(165deg, #1b1624 0%, #110d16 100%)",
  ].join(", "),
} as const satisfies Record<ThemeMode, string>;

export const NOCTURNE_PREVIEW_CARD = {
  light: {
    surface: NOCTURNE_LIGHT.neutrals.card,
    boxShadow: [
      "0 8px 18px -12px rgb(62 38 22 / 0.38)",
      `0 0 0 1px ${NOCTURNE_ACCENTS.light[0]}40`,
      `inset 0 0 0 3px ${NOCTURNE_LIGHT.neutrals.card}`,
      `inset 0 0 0 4px ${NOCTURNE_ACCENTS.light[0]}2E`,
    ].join(", "),
  },
  dark: {
    surface: NOCTURNE_DARK.neutrals.card,
    boxShadow: [
      "0 12px 24px -12px rgb(0 0 0 / 0.7)",
      `0 0 0 1px ${NOCTURNE_ACCENTS.dark[0]}3D`,
      `inset 0 0 0 3px ${NOCTURNE_DARK.neutrals.card}`,
      `inset 0 0 0 4px ${NOCTURNE_ACCENTS.dark[0]}30`,
    ].join(", "),
  },
} as const satisfies Record<ThemeMode, { surface: string; boxShadow: string }>;
