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

/** Themes scene progress from which the dock slides into the stage. */
export const THEME_DOCK_VISIBLE_AT = 0.64;

/** Themes scene progress from which the dock accepts manual input. */
export const THEME_DOCK_INTERACTIVE_AT = 0.7;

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
