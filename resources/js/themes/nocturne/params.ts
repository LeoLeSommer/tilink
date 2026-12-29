import type { ThemeMode } from "@/themes/themeTypes";

import type { MeasureClef, MeasureMotif } from "./measureTiles";
import { mulberry32 } from "./measureTiles";

// Frozen Nocturne scene choreography (mockup 04-scene-gl-flow.js defaults).
// Production runs at SPEED_FACTOR = 0.2x with no user-facing speed or pause UI.

export const SPEED_FACTOR = 0.2;
export const STATIC_TIME = 1.7;
export const MAX_FRAME_DELTA = 0.1;
export const MIN_FRAME_INTERVAL_MS = 1000 / 30;
export const MAX_DPR = 2;
export const POT_W = 1024;
export const POT_H = 256;
export const SEGMENTS = 96;

export type RibbonDepth = "far" | "mid";

export type RibbonSpec = {
  readonly id: string;
  readonly depth: RibbonDepth;
  readonly motif: MeasureMotif;
  readonly clef: MeasureClef;
  readonly keySharps: number;
  readonly keyFlats: number;
  readonly seed: number;
  readonly scale: number;
  readonly uSpan: number;
  readonly cx: number;
  readonly cy: number;
  readonly rot: number;
  readonly driftAx: number;
  readonly driftAy: number;
  readonly driftFreqX: number;
  readonly driftFreqY: number;
  readonly rotSway: number;
  readonly rotFreq: number;
  readonly flowRate: number;
  readonly amp1: number;
  readonly freq1: number;
  readonly speed1: number;
  readonly amp2: number;
  readonly freq2: number;
  readonly speed2: number;
  readonly opL: number;
  readonly opD: number;
};

const RIBBON_SPEC_LIST: readonly RibbonSpec[] = [
  // Far plane: finer engraving scale, delicate ink.
  {
    id: "f0",
    depth: "far",
    motif: "arpege",
    clef: "treble",
    keySharps: 2,
    keyFlats: 0,
    seed: 211,
    scale: 0.58,
    uSpan: 1.65,
    cx: 0.22,
    cy: 0.11,
    rot: -10,
    driftAx: 0.045,
    driftAy: 0.045,
    driftFreqX: 0.44,
    driftFreqY: 0.53,
    rotSway: 0.13,
    rotFreq: 0.47,
    flowRate: 0.055,
    amp1: 30,
    freq1: 0.72,
    speed1: 1.45,
    amp2: 10,
    freq2: 1.7,
    speed2: -1.1,
    opL: 0.42,
    opD: 0.42,
  },
  {
    id: "f1",
    depth: "far",
    motif: "basse",
    clef: "bass",
    keySharps: 1,
    keyFlats: 0,
    seed: 227,
    scale: 0.56,
    uSpan: 1.6,
    cx: 0.78,
    cy: 0.16,
    rot: 11,
    driftAx: 0.05,
    driftAy: 0.04,
    driftFreqX: 0.51,
    driftFreqY: 0.38,
    rotSway: 0.15,
    rotFreq: 0.41,
    flowRate: -0.06,
    amp1: 28,
    freq1: 0.68,
    speed1: 1.6,
    amp2: 9,
    freq2: 1.8,
    speed2: -0.95,
    opL: 0.4,
    opD: 0.4,
  },
  {
    id: "f2",
    depth: "far",
    motif: "stacc",
    clef: "treble",
    keySharps: 0,
    keyFlats: 2,
    seed: 239,
    scale: 0.55,
    uSpan: 1.6,
    cx: 0.24,
    cy: 0.88,
    rot: 8,
    driftAx: 0.04,
    driftAy: 0.05,
    driftFreqX: 0.37,
    driftFreqY: 0.49,
    rotSway: 0.12,
    rotFreq: 0.55,
    flowRate: 0.065,
    amp1: 26,
    freq1: 0.78,
    speed1: 1.55,
    amp2: 9,
    freq2: 1.6,
    speed2: -1.15,
    opL: 0.42,
    opD: 0.42,
  },
  // Mid plane: larger, readable measures flowing along floating ribbons.
  {
    id: "m0",
    depth: "mid",
    motif: "chant",
    clef: "treble",
    keySharps: 1,
    keyFlats: 0,
    seed: 311,
    scale: 0.78,
    uSpan: 1.38,
    cx: 0.19,
    cy: 0.27,
    rot: -13,
    driftAx: 0.042,
    driftAy: 0.055,
    driftFreqX: 0.48,
    driftFreqY: 0.62,
    rotSway: 0.16,
    rotFreq: 0.46,
    flowRate: 0.055,
    amp1: 40,
    freq1: 0.7,
    speed1: 1.55,
    amp2: 13,
    freq2: 1.8,
    speed2: -1.15,
    opL: 0.8,
    opD: 0.8,
  },
  {
    id: "m1",
    depth: "mid",
    motif: "accords",
    clef: "treble",
    keySharps: 0,
    keyFlats: 2,
    seed: 337,
    scale: 0.76,
    uSpan: 1.4,
    cx: 0.81,
    cy: 0.28,
    rot: 14,
    driftAx: 0.045,
    driftAy: 0.05,
    driftFreqX: 0.57,
    driftFreqY: 0.45,
    rotSway: 0.17,
    rotFreq: 0.52,
    flowRate: -0.05,
    amp1: 42,
    freq1: 0.65,
    speed1: 1.35,
    amp2: 12,
    freq2: 1.7,
    speed2: -1.05,
    opL: 0.76,
    opD: 0.76,
  },
  {
    id: "m2",
    depth: "mid",
    motif: "baroque",
    clef: "treble",
    keySharps: 2,
    keyFlats: 0,
    seed: 353,
    scale: 0.8,
    uSpan: 1.32,
    cx: 0.52,
    cy: 0.64,
    rot: -5,
    driftAx: 0.05,
    driftAy: 0.048,
    driftFreqX: 0.43,
    driftFreqY: 0.58,
    rotSway: 0.14,
    rotFreq: 0.49,
    flowRate: 0.068,
    amp1: 38,
    freq1: 0.75,
    speed1: 1.7,
    amp2: 14,
    freq2: 1.9,
    speed2: -1.25,
    opL: 0.86,
    opD: 0.85,
  },
  {
    id: "m3",
    depth: "mid",
    motif: "arpege",
    clef: "treble",
    keySharps: 0,
    keyFlats: 0,
    seed: 367,
    scale: 0.74,
    uSpan: 1.45,
    cx: 0.3,
    cy: 0.47,
    rot: 16,
    driftAx: 0.038,
    driftAy: 0.052,
    driftFreqX: 0.6,
    driftFreqY: 0.42,
    rotSway: 0.18,
    rotFreq: 0.44,
    flowRate: -0.058,
    amp1: 36,
    freq1: 0.8,
    speed1: 1.6,
    amp2: 11,
    freq2: 2.0,
    speed2: -1.3,
    opL: 0.72,
    opD: 0.72,
  },
  {
    id: "m4",
    depth: "mid",
    motif: "chant",
    clef: "treble",
    keySharps: 1,
    keyFlats: 0,
    seed: 383,
    scale: 0.72,
    uSpan: 1.5,
    cx: 0.85,
    cy: 0.76,
    rot: -17,
    driftAx: 0.04,
    driftAy: 0.05,
    driftFreqX: 0.46,
    driftFreqY: 0.54,
    rotSway: 0.15,
    rotFreq: 0.61,
    flowRate: 0.06,
    amp1: 35,
    freq1: 0.76,
    speed1: 1.48,
    amp2: 11,
    freq2: 1.85,
    speed2: -1.2,
    opL: 0.76,
    opD: 0.76,
  },
];

export const RIBBON_SPECS: readonly RibbonSpec[] = Object.freeze(
  RIBBON_SPEC_LIST.map((spec) => Object.freeze(spec)),
);

export const COMPACT_RIBBON_IDS = [
  "m0",
  "m2",
  "m3",
  "m4",
  "f0",
] as const satisfies readonly string[];

export function activeRibbonSpecs(compact: boolean): readonly RibbonSpec[] {
  if (!compact) {
    return RIBBON_SPECS;
  }

  return RIBBON_SPECS.filter((spec) =>
    (COMPACT_RIBBON_IDS as readonly string[]).includes(spec.id),
  );
}

export const NOCTURNE_INK_COLORS = {
  light: { far: "#6a533e", mid: "#2c1d11" },
  dark: { far: "#e7c78d", mid: "#fbe4b8" },
} as const satisfies Record<ThemeMode, Record<RibbonDepth, string>>;

export const NOCTURNE_HALO_STYLES = {
  light: { color: "rgba(252, 247, 236, 0.92)", blur: 5 },
  dark: { color: "rgba(11, 7, 14, 0.88)", blur: 6 },
} as const satisfies Record<ThemeMode, { color: string; blur: number }>;

export function advanceSceneTime(timeSec: number, dtSeconds: number): number {
  const dt = Math.min(
    MAX_FRAME_DELTA,
    Math.max(0, Number.isFinite(dtSeconds) ? dtSeconds : 0),
  );

  return timeSec + dt * SPEED_FACTOR;
}

export function ribbonOpacity(spec: RibbonSpec, mode: ThemeMode): number {
  return mode === "dark" ? spec.opD : spec.opL;
}

export function ribbonPose(
  spec: RibbonSpec,
  timeSec: number,
  cssW: number,
  cssH: number,
): { originX: number; originY: number; rot: number } {
  const originX =
    (spec.cx +
      spec.driftAx * Math.sin(timeSec * spec.driftFreqX + (spec.seed % 7))) *
    cssW;
  const originY =
    (spec.cy +
      spec.driftAy *
        Math.sin(timeSec * spec.driftFreqY + (spec.seed % 11) * 0.6)) *
    cssH;
  const rot =
    (spec.rot * Math.PI) / 180 +
    spec.rotSway * Math.sin(timeSec * spec.rotFreq + (spec.seed % 5));

  return { originX, originY, rot };
}

export type MoteParams = {
  readonly key: string;
  readonly sizePx: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly durationS: number;
  readonly delayS: number;
  readonly dxPx: number;
};

const MOTE_COUNT_DESKTOP = 20;
const MOTE_COUNT_COMPACT = 12;

export function moteParams(compact: boolean): readonly MoteParams[] {
  const count = compact ? MOTE_COUNT_COMPACT : MOTE_COUNT_DESKTOP;
  const rnd = mulberry32(999);
  const motes: MoteParams[] = [];

  for (let i = 0; i < count; i++) {
    const size = 4 + rnd() * 6;
    const left = rnd() * 94 + 3;
    const top = rnd() * 86 + 7;
    const duration = 5 + rnd() * 6;
    const delay = -rnd() * 10;
    const dx = (rnd() - 0.5) * 70;

    motes.push({
      key: `mote-${i}`,
      sizePx: Math.round(size * 10) / 10,
      leftPct: Math.round(left * 100) / 100,
      topPct: Math.round(top * 100) / 100,
      durationS: Math.round(duration * 10) / 10,
      delayS: Math.round(delay * 100) / 100,
      dxPx: Math.round(dx * 10) / 10,
    });
  }

  return motes;
}
