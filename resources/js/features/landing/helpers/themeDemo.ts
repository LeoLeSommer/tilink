import type { DemoThemeId } from "@/features/theme-playground";

const AQUARELLE_AT = 0.15;
const SAKURA_AT = 0.35;

/** Themes chapter progress from which the dock accepts manual input. */
export const THEME_DOCK_INTERACTIVE_AT = SAKURA_AT;

/**
 * Theme shown by the scroll-driven demo. Untouched, progress cycles
 * Basic -> Aquarelle -> Sakura and rewinds when scrolling back. Once the
 * visitor interacts, the demo never overrides the manual choice.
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

  if (progress >= AQUARELLE_AT) {
    return "aquarelle";
  }

  return "basic";
}
