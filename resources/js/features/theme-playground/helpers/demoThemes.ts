import { resolveThemeTint } from "@/themes/tintPreference";
import {
  getTheme,
  resolveThemeColors,
  resolveThemeMode,
  TINTS,
  type ThemeColors,
  type ThemeEntry,
  type ThemeMode,
  type TintId,
} from "@/themes/themeTokens";

export const DEMO_THEME_IDS = [
  "basic",
  "stripes",
  "aquarelle",
  "cloud",
  "hippie",
  "sakura",
] as const;

export type DemoThemeId = (typeof DEMO_THEME_IDS)[number];

export const DEMO_THEMES = DEMO_THEME_IDS.map((id) => getTheme(id));

export type DemoThemeState = {
  themeId: DemoThemeId;
  tintId: TintId;
  tintTouched: boolean;
  hue: number | null;
  mode: ThemeMode;
  backgroundOnly: boolean;
};

export const INITIAL_DEMO_STATE: DemoThemeState = {
  themeId: "basic",
  tintId: TINTS[0].id,
  tintTouched: false,
  hue: null,
  mode: "light",
  backgroundOnly: false,
};

export type ResolvedDemoTheme = {
  theme: ThemeEntry;
  resolvedMode: ThemeMode;
  resolvedTint: ReturnType<typeof resolveThemeTint>;
  colors: ThemeColors;
  tintable: boolean;
  fixedMode: boolean;
};

export function resolveDemoState(state: DemoThemeState): ResolvedDemoTheme {
  const theme = getTheme(state.themeId);
  const resolvedMode = resolveThemeMode(state.themeId, state.mode);
  const resolvedTint = resolveThemeTint(
    theme,
    state.tintTouched ? state.tintId : undefined,
    state.hue ?? undefined,
  );
  const colors = resolveThemeColors(
    state.themeId,
    resolvedTint.tintId,
    resolvedMode,
    resolvedTint.hue,
  );

  return {
    theme,
    resolvedMode,
    resolvedTint,
    colors,
    tintable: theme.tint !== null,
    fixedMode: theme.mode !== null,
  };
}

export function themeSwatch(themeId: DemoThemeId): string {
  const colors = resolveThemeColors(themeId, undefined, "light");

  return `linear-gradient(135deg, ${colors.primary} 0 55%, ${colors.background} 55% 100%)`;
}
