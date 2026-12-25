import { SAKURA_PETAL_COLORS } from "./palette";

export type SakuraPetal = {
  top: string;
  width: string;
  duration: string;
  delay: string;
  drift: string;
  color: string;
};

const SEED = 20261218;
const NORMAL_COUNT = 38;
const COMPACT_COUNT = 18;
const MODULUS = 4294967296;

export function sakuraPetals(compact: boolean): SakuraPetal[] {
  const count = compact ? COMPACT_COUNT : NORMAL_COUNT;
  let seed = SEED;

  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % MODULUS;

    return seed / MODULUS;
  };

  return Array.from({ length: count }, (_, index) => {
    // Draw order matches the validated mockup so every index stays stable.
    const width = 13 + rand() * 18;
    const top = -6 + rand() * 102;
    const duration = 9 + rand() * 8;
    const delay = -(rand() * 17);
    const drift = -7 + rand() * 16;

    return {
      top: `${top.toFixed(1)}%`,
      width: `${width.toFixed(1)}px`,
      duration: `${duration.toFixed(1)}s`,
      delay: `${delay.toFixed(1)}s`,
      drift: `${drift.toFixed(1)}vh`,
      color: SAKURA_PETAL_COLORS[index % SAKURA_PETAL_COLORS.length],
    };
  });
}
