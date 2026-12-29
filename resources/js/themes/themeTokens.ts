import { BEACH_DARK, BEACH_LIGHT } from "@/themes/beach/palette";
import { CLOUD_NEUTRALS, CLOUD_PRIMARY } from "@/themes/cloud/palette";
import { HIPPIE_NEUTRALS } from "@/themes/hippie/palette";
import { NOCTURNE_DARK, NOCTURNE_LIGHT } from "@/themes/nocturne/palette";
import { POOL_DARK, POOL_LIGHT, type PoolPalette } from "@/themes/pool/palette";
import { POP_PUNK_NEUTRALS } from "@/themes/pop-punk/palette";
import { SAKURA_NEUTRALS, SAKURA_PRIMARY } from "@/themes/sakura/palette";
import {
  contrastRatio,
  hslToHex,
  mixHex,
  pickContrastColor,
} from "@/themes/themeColor";
import type {
  NeutralColors,
  ThemeColors,
  ThemeMode,
} from "@/themes/themeTypes";

export type {
  NeutralColors,
  ThemeColors,
  ThemeMode,
} from "@/themes/themeTypes";

type TintDefinition = {
  id: string;
  labelKey: string;
  light: string;
  dark: string;
};

export const TINTS = [
  {
    id: "sage",
    labelKey: "theme.tintSage",
    light: "#5B7F6B",
    dark: "#8FB49C",
  },
  {
    id: "ocean",
    labelKey: "theme.tintOcean",
    light: "#4C7D9E",
    dark: "#7FB3D1",
  },
  {
    id: "plum",
    labelKey: "theme.tintPlum",
    light: "#7D6399",
    dark: "#B49BD0",
  },
  {
    id: "terracotta",
    labelKey: "theme.tintTerracotta",
    light: "#B0674A",
    dark: "#D89B7E",
  },
  {
    id: "amber",
    labelKey: "theme.tintAmber",
    light: "#A8822F",
    dark: "#D9B45E",
  },
  {
    id: "rose",
    labelKey: "theme.tintRose",
    light: "#A95C74",
    dark: "#D397AA",
  },
] as const satisfies readonly TintDefinition[];

export type TintId = (typeof TINTS)[number]["id"];

const LIGHT_NEUTRALS = {
  background: "#F7F6F2",
  foreground: "#242A2E",
  card: "#FFFFFF",
  muted: "#EFEFEA",
  mutedForeground: "#5C615E",
  border: "#E1E2DC",
  destructive: "#A9564E",
  shadow: "#242A2E",
} as const satisfies NeutralColors;

const DARK_NEUTRALS = {
  background: "#14191B",
  foreground: "#F2F1EB",
  card: "#1C2225",
  muted: "#252C2F",
  mutedForeground: "#A0A9A4",
  border: "#2E3639",
  destructive: "#C9796F",
  shadow: "#000000",
} as const satisfies NeutralColors;

type ThemeDefinition = {
  id: string;
  labelKey: string;
  taglineKey: string;
  accents: number;
  wallpaper: boolean;
  premium: boolean;
} & (
  | { mode: null; tint: { defaultTintId: TintId }; neutrals: null }
  | { mode: ThemeMode; tint: null; primary: string; neutrals: NeutralColors }
  | { mode: null; tint: null; palettes: Record<ThemeMode, PoolPalette> }
);

export const THEMES = [
  {
    id: "basic",
    mode: null,
    labelKey: "theme.basic",
    taglineKey: "theme.basicTagline",
    tint: { defaultTintId: "sage" },
    neutrals: null,
    accents: 1,
    wallpaper: true,
    premium: false,
  },
  {
    id: "dots",
    mode: null,
    labelKey: "theme.dots",
    taglineKey: "theme.dotsTagline",
    tint: { defaultTintId: "ocean" },
    neutrals: null,
    accents: 1,
    wallpaper: false,
    premium: false,
  },
  {
    id: "stripes",
    mode: null,
    labelKey: "theme.stripes",
    taglineKey: "theme.stripesTagline",
    tint: { defaultTintId: "plum" },
    neutrals: null,
    accents: 1,
    wallpaper: false,
    premium: true,
  },
  {
    id: "cracks",
    mode: null,
    labelKey: "theme.cracks",
    taglineKey: "theme.cracksTagline",
    tint: { defaultTintId: "terracotta" },
    neutrals: null,
    accents: 1,
    wallpaper: false,
    premium: true,
  },
  {
    id: "pop-punk",
    mode: "dark",
    labelKey: "theme.popPunk",
    taglineKey: "theme.popPunkTagline",
    tint: null,
    primary: "#D397AA",
    neutrals: POP_PUNK_NEUTRALS,
    accents: 6,
    wallpaper: false,
    premium: true,
  },
  {
    id: "hippie",
    mode: "light",
    labelKey: "theme.hippie",
    taglineKey: "theme.hippieTagline",
    tint: null,
    primary: "#A8822F",
    neutrals: HIPPIE_NEUTRALS,
    accents: 6,
    wallpaper: false,
    premium: true,
  },
  {
    id: "aquarelle",
    mode: null,
    labelKey: "theme.aquarelle",
    taglineKey: "theme.aquarelleTagline",
    tint: { defaultTintId: "plum" },
    neutrals: null,
    accents: 1,
    wallpaper: false,
    premium: true,
  },
  {
    id: "pool",
    mode: null,
    labelKey: "theme.pool",
    taglineKey: "theme.poolTagline",
    tint: null,
    palettes: { light: POOL_LIGHT, dark: POOL_DARK },
    accents: 6,
    wallpaper: false,
    premium: true,
  },
  {
    id: "cloud",
    mode: "light",
    labelKey: "theme.cloud",
    taglineKey: "theme.cloudTagline",
    tint: null,
    primary: CLOUD_PRIMARY,
    neutrals: CLOUD_NEUTRALS,
    accents: 6,
    wallpaper: false,
    premium: true,
  },
  {
    id: "beach",
    mode: null,
    labelKey: "theme.beach",
    taglineKey: "theme.beachTagline",
    tint: null,
    palettes: { light: BEACH_LIGHT, dark: BEACH_DARK },
    accents: 6,
    wallpaper: false,
    premium: true,
  },
  {
    id: "sakura",
    mode: "light",
    labelKey: "theme.sakura",
    taglineKey: "theme.sakuraTagline",
    tint: null,
    primary: SAKURA_PRIMARY,
    neutrals: SAKURA_NEUTRALS,
    accents: 6,
    wallpaper: false,
    premium: true,
  },
  {
    id: "nocturne",
    mode: null,
    labelKey: "theme.nocturne",
    taglineKey: "theme.nocturneTagline",
    tint: null,
    palettes: { light: NOCTURNE_LIGHT, dark: NOCTURNE_DARK },
    accents: 6,
    wallpaper: false,
    premium: true,
  },
] as const satisfies readonly ThemeDefinition[];

export type ThemeId = (typeof THEMES)[number]["id"];

type TintEntry = (typeof TINTS)[number];
export type ThemeEntry = (typeof THEMES)[number];
type TintableTheme = Extract<ThemeEntry, { tint: { defaultTintId: TintId } }>;

const TINT_BY_ID = Object.fromEntries(
  TINTS.map((tint) => [tint.id, tint]),
) as Record<TintId, TintEntry>;

const THEME_BY_ID = Object.fromEntries(
  THEMES.map((theme) => [theme.id, theme]),
) as Record<ThemeId, ThemeEntry>;

const TINTABLE_THEMES = THEMES.filter(
  (theme): theme is TintableTheme => theme.tint !== null,
);

export type TintableThemeId = (typeof TINTABLE_THEMES)[number]["id"];

export const DEFAULT_THEME_ID = "basic" satisfies ThemeId;

export const DEFAULT_MODE = "light" satisfies ThemeMode;

export const DEFAULT_TINTS = Object.fromEntries(
  TINTABLE_THEMES.map((theme) => [theme.id, theme.tint.defaultTintId]),
) as Record<TintableThemeId, TintId>;

export function getTheme(themeId: ThemeId): ThemeEntry {
  return THEME_BY_ID[themeId];
}

export function resolveThemeMode(themeId: ThemeId, mode: ThemeMode): ThemeMode {
  return getTheme(themeId).mode ?? mode;
}

export function getTint(tintId: TintId): TintEntry {
  return TINT_BY_ID[tintId];
}

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function isTintId(value: unknown): value is TintId {
  return TINTS.some((tint) => tint.id === value);
}

const MIN_TINT_CONTRAST = 4.5;
const LIGHT_HUE_SATURATION = 42;
const LIGHT_HUE_LIGHTNESS = 42;
const DARK_HUE_SATURATION = 48;
const DARK_HUE_LIGHTNESS = 64;

export function isTintHue(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 359
  );
}

export function deriveHueTint(hue: number, mode: ThemeMode): string {
  const isDark = mode === "dark";
  const saturation = isDark ? DARK_HUE_SATURATION : LIGHT_HUE_SATURATION;
  const step = isDark ? 1 : -1;
  let lightness = isDark ? DARK_HUE_LIGHTNESS : LIGHT_HUE_LIGHTNESS;
  let primary = hslToHex(hue, saturation, lightness);

  while (
    contrastRatio(primary, pickContrastColor(primary)) < MIN_TINT_CONTRAST &&
    lightness + step >= 0 &&
    lightness + step <= 100
  ) {
    lightness += step;
    primary = hslToHex(hue, saturation, lightness);
  }

  return primary;
}

export function resolveThemeColors(
  themeId: ThemeId,
  tintId?: TintId,
  mode: ThemeMode = DEFAULT_MODE,
  hue?: number,
): ThemeColors {
  const theme = getTheme(themeId);
  const resolvedMode = theme.mode ?? mode;
  const isDark = resolvedMode === "dark";
  let neutrals: NeutralColors;
  let primary: string;

  if ("palettes" in theme) {
    const palette = theme.palettes[resolvedMode];

    neutrals = palette.neutrals;
    primary = palette.primary;
  } else {
    neutrals = theme.neutrals ?? (isDark ? DARK_NEUTRALS : LIGHT_NEUTRALS);
    primary = theme.tint
      ? isTintHue(hue)
        ? deriveHueTint(hue, resolvedMode)
        : getTint(tintId ?? theme.tint.defaultTintId)[resolvedMode]
      : theme.primary;
  }
  const secondary = mixHex(neutrals.background, primary, isDark ? 0.12 : 0.1);
  const secondaryForeground = mixHex(
    neutrals.foreground,
    primary,
    isDark ? 0.28 : 0.3,
  );

  return {
    ...neutrals,
    popover: neutrals.card,
    popoverForeground: neutrals.foreground,
    surface: mixHex(neutrals.background, primary, isDark ? 0.2 : 0.14),
    surfaceForeground: mixHex(
      neutrals.foreground,
      primary,
      isDark ? 0.35 : 0.42,
    ),
    primary,
    primaryForeground: pickContrastColor(primary),
    secondary,
    secondaryForeground,
    accent: secondary,
    accentForeground: secondaryForeground,
    input: neutrals.border,
    ring: primary,
  };
}

export function toCssVariables(
  colors: ThemeColors,
): Record<`--${string}`, string> {
  return {
    "--background": colors.background,
    "--foreground": colors.foreground,
    "--card": colors.card,
    "--card-foreground": colors.foreground,
    "--popover": colors.popover,
    "--popover-foreground": colors.popoverForeground,
    "--primary": colors.primary,
    "--primary-foreground": colors.primaryForeground,
    "--secondary": colors.secondary,
    "--secondary-foreground": colors.secondaryForeground,
    "--muted": colors.muted,
    "--muted-foreground": colors.mutedForeground,
    "--accent": colors.accent,
    "--accent-foreground": colors.accentForeground,
    "--destructive": colors.destructive,
    "--border": colors.border,
    "--input": colors.input,
    "--ring": colors.ring,
    "--surface": colors.surface,
    "--surface-foreground": colors.surfaceForeground,
  };
}
