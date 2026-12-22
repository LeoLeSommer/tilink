export const PREFERS_REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// The watercolour backdrop repaints at 30 fps: soft ink diffusion stays smooth while halving
// simulation, display shader and glass backdrop-filter work.
export const MIN_FRAME_INTERVAL_MS = 1000 / 30;

// Reduced motion: seeded drops pre-simulated once, then no animation loop.
export const STATIC_DROPS = [
  { x: 0.24, y: 0.38 },
  { x: 0.58, y: 0.62 },
  { x: 0.82, y: 0.3 },
] as const;

export const STATIC_SIMULATION_STEPS = 24;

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
