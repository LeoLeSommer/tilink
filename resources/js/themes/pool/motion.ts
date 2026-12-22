export const PREFERS_REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// The caustic backdrop repaints at 30 fps: the slow water motion stays smooth while halving
// fragment shader and compositing work.
export const MIN_FRAME_INTERVAL_MS = 1000 / 30;

export const MAX_DPR = 1.5;
export const DESKTOP_DETAIL = 0.8;
export const COMPACT_DETAIL = 0.55;

export function shouldAnimate(
  reducedMotion: boolean,
  documentHidden: boolean,
): boolean {
  return !reducedMotion && !documentHidden;
}

export function shouldReduceMotion(
  reducedMotion: boolean,
  systemReduced: boolean,
): boolean {
  return reducedMotion || systemReduced;
}

function defaultMatches(query: string): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }

  return window.matchMedia(query).matches;
}

export function prefersReducedMotion(
  matches: (query: string) => boolean = defaultMatches,
): boolean {
  return matches(PREFERS_REDUCED_MOTION_QUERY);
}

export function clampDpr(dpr: number): number {
  if (!Number.isFinite(dpr) || dpr <= 0) {
    return 1;
  }

  return Math.min(dpr, MAX_DPR);
}

export function renderDetail(compact: boolean): number {
  return compact ? COMPACT_DETAIL : DESKTOP_DETAIL;
}

export function canvasPixelSize(
  width: number,
  height: number,
  dpr: number,
  compact: boolean,
): { width: number; height: number } {
  const scale = clampDpr(dpr) * renderDetail(compact);

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
