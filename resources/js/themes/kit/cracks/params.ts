export type CrackSeed = {
  x: number;
  y: number;
  phase: number;
  strength: number;
};

export const CRACKS_TEXTURES = {
  coarse: "/textures/pop-punk-cracks.png",
  fine: "/textures/pop-punk-cracks-fine.png",
} as const;

export const CRACKS_PARAMS = {
  coarseTile: 1400,
  fineTile: 1100,
  fineOffsetX: 200,
  fineOffsetY: 120,
  period: 22,
  maxRadius: 2.35,
  trail: 0.92,
  startTime: 5.5,
  glow: {
    light: 0.72,
    dark: 0.85,
  },
  exposure: {
    light: 1.35,
    dark: 1,
  },
  revealFloor: {
    light: 0.26,
    dark: 0.42,
  },
  glowBlurRatio: 0.009,
  seeds: [
    { x: 0.12, y: 0.18, phase: 0.02, strength: 0.95 },
    { x: 0.86, y: 0.12, phase: 0.22, strength: 0.85 },
    { x: 0.52, y: 0.52, phase: 0.43, strength: 0.78 },
    { x: 0.08, y: 0.86, phase: 0.63, strength: 0.88 },
    { x: 0.9, y: 0.82, phase: 0.82, strength: 0.92 },
  ],
} as const satisfies {
  coarseTile: number;
  fineTile: number;
  fineOffsetX: number;
  fineOffsetY: number;
  period: number;
  maxRadius: number;
  trail: number;
  startTime: number;
  glow: { light: number; dark: number };
  exposure: { light: number; dark: number };
  revealFloor: { light: number; dark: number };
  glowBlurRatio: number;
  seeds: readonly CrackSeed[];
};

export const CRACK_SEED_COUNT = CRACKS_PARAMS.seeds.length;
