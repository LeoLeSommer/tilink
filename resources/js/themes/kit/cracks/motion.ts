export const PREFERS_REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// The crack backdrop repaints at 30 fps: slow propagation stays smooth while halving
// fragment shader work.
export const MIN_FRAME_INTERVAL_MS = 1000 / 30;

export const MAX_DPR = 1.5;
export const DESKTOP_SCALE = 0.85;
export const COMPACT_SCALE = 0.55;
export const MAX_CANVAS_PIXELS = 1_200_000;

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

export function canvasPixelSize(
  width: number,
  height: number,
  dpr: number,
  compact: boolean,
): { width: number; height: number } {
  const scale = clampDpr(dpr) * (compact ? COMPACT_SCALE : DESKTOP_SCALE);
  let pixelWidth = Math.max(1, Math.round(width * scale));
  let pixelHeight = Math.max(1, Math.round(height * scale));

  if (pixelWidth * pixelHeight > MAX_CANVAS_PIXELS) {
    const shrink = Math.sqrt(MAX_CANVAS_PIXELS / (pixelWidth * pixelHeight));

    pixelWidth = Math.max(1, Math.floor(pixelWidth * shrink));
    pixelHeight = Math.max(1, Math.floor(pixelHeight * shrink));
  }

  return { width: pixelWidth, height: pixelHeight };
}
