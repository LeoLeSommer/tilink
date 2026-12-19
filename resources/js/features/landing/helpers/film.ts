export const FILM_WIDGETS = [
  { id: "text", threshold: 0.15 },
  { id: "links", threshold: 0.3 },
  { id: "image", threshold: 0.45 },
  { id: "gallery", threshold: 0.6 },
  { id: "spotify", threshold: 0.75 },
] as const;

export type FilmWidgetId = (typeof FILM_WIDGETS)[number]["id"];

export const FILM_WIDGET_IDS: FilmWidgetId[] = FILM_WIDGETS.map(
  (widget) => widget.id,
);

/** Widgets placed in the film grid at the given grid chapter progress. */
export function placedWidgets(progress: number): FilmWidgetId[] {
  return FILM_WIDGETS.filter((widget) => progress >= widget.threshold).map(
    (widget) => widget.id,
  );
}

export const FILM_CHAPTERS = ["grid", "arrange", "themes"] as const;

export type FilmChapter = (typeof FILM_CHAPTERS)[number];
export type FilmStep = "hero" | FilmChapter;

export type FilmBlock = {
  step: FilmStep;
  top: number;
  bottom: number;
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Progress of a chapter block through the viewport top: 0 when the block's
 * top reaches the viewport top, 1 when its bottom reaches the viewport top.
 */
export function chapterProgress(top: number, height: number): number {
  if (height <= 0) {
    return 0;
  }

  return clamp(-top / height, 0, 1);
}

/** The active step is the last block whose top has passed the viewport center. */
export function resolveFilmStep(
  blocks: FilmBlock[],
  viewportHeight: number,
): FilmStep {
  const center = viewportHeight / 2;
  let active: FilmStep = "hero";

  for (const block of blocks) {
    if (block.top <= center) {
      active = block.step;
    }
  }

  return active;
}
