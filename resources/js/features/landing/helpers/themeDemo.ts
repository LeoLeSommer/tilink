import type { DemoThemeId } from "@/features/theme-playground";

const AQUARELLE_AT = 0.16;
const CLOUD_AT = 0.34;
const SAKURA_AT = 0.52;

export const DEMO_CYCLE_THEME_IDS: readonly DemoThemeId[] = [
  "basic",
  "aquarelle",
  "cloud",
  "sakura",
];

/** Themes scene progress from which the manual-input hint is shown. */
export const THEME_HINT_VISIBLE_AT = 0.64;

/**
 * Theme shown by the scroll-driven demo. Untouched, progress cycles
 * Basic -> Aquarelle -> Cloud -> Sakura and rewinds when scrolling back. Once
 * the visitor interacts, the demo never overrides the manual choice.
 */
export function themeDemoTheme(
  progress: number,
  userTouched: boolean,
  currentTheme: DemoThemeId,
): DemoThemeId {
  if (userTouched) {
    return currentTheme;
  }

  if (progress >= SAKURA_AT) {
    return "sakura";
  }

  if (progress >= CLOUD_AT) {
    return "cloud";
  }

  if (progress >= AQUARELLE_AT) {
    return "aquarelle";
  }

  return "basic";
}
