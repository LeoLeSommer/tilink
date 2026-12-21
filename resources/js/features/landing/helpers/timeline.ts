export const LANDING_SCENES = ["place", "compose", "themes", "share"] as const;

export type LandingScene = (typeof LANDING_SCENES)[number];
export type LandingStep = "hero" | LandingScene;

export const PAGE_WIDGET_IDS = [
  "text",
  "gallery",
  "links",
  "event",
  "spotify",
  "social-instagram",
  "social-tiktok",
  "social-facebook",
  "social-linkedin",
] as const;

export type PageWidgetId = (typeof PAGE_WIDGET_IDS)[number];

export const PLACE_BEATS = [
  { id: "text", threshold: 0.08 },
  { id: "gallery", threshold: 0.16 },
  { id: "links", threshold: 0.24 },
  { id: "event", threshold: 0.32 },
  { id: "spotify", threshold: 0.4 },
  { id: "social-instagram", threshold: 0.48 },
  { id: "social-tiktok", threshold: 0.54 },
  { id: "social-facebook", threshold: 0.6 },
  { id: "social-linkedin", threshold: 0.66 },
] as const satisfies readonly { id: PageWidgetId; threshold: number }[];

export const COPY_THRESHOLDS: Record<
  LandingScene,
  readonly [number, number, number]
> = {
  place: [0.05, 0.28, 0.52],
  compose: [0.05, 0.32, 0.66],
  themes: [0.04, 0.2, 0.58],
  share: [0.06, 0.3, 0.52],
};

export const SHARE_BEATS: readonly [number, number, number] = [0.1, 0.34, 0.58];

export type SceneBlock = {
  scene: LandingScene;
  top: number;
  bottom: number;
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Widgets placed on the grid at the given place scene progress. */
export function placedWidgets(progress: number): PageWidgetId[] {
  return PLACE_BEATS.filter((beat) => progress >= beat.threshold).map(
    (beat) => beat.id,
  );
}

/** Count of reveal beats passed, from 0 to thresholds.length. */
export function revealStep(
  progress: number,
  thresholds: readonly [number, number, number],
): number {
  return thresholds.filter((threshold) => progress >= threshold).length;
}

/**
 * Progress of a pinned scene wrapper: 0 when its top reaches the viewport
 * top, 1 when its bottom reaches the viewport bottom and the stage unpins.
 */
export function sceneProgress(
  top: number,
  height: number,
  viewportHeight: number,
): number {
  const travel = height - viewportHeight;

  if (travel <= 0) {
    return top <= 0 ? 1 : 0;
  }

  return clamp(-top / travel, 0, 1);
}

/** Active scene is the last scene wrapper whose top has passed mid-viewport. */
export function resolveActiveScene(
  blocks: readonly SceneBlock[],
  viewportHeight: number,
): LandingStep {
  const center = viewportHeight / 2;
  let active: LandingStep = "hero";

  for (const block of blocks) {
    if (block.top <= center) {
      active = block.scene;
    }
  }

  return active;
}
