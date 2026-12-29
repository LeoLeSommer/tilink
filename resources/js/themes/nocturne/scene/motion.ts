export const PREFERS_REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const MAX_DPR = 2;

export function shouldAnimate(
  reducedMotion: boolean,
  documentHidden: boolean,
  inView = true,
): boolean {
  return !reducedMotion && !documentHidden && inView;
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

export function canvasPixelSize(
  cssWidth: number,
  cssHeight: number,
  dpr: number,
): { width: number; height: number } {
  const scale = clampDpr(dpr);

  return {
    width: Math.max(1, Math.round(cssWidth * scale)),
    height: Math.max(1, Math.round(cssHeight * scale)),
  };
}
