import {
  MIN_FRAME_INTERVAL_MS,
  PREFERS_REDUCED_MOTION_QUERY,
  prefersReducedMotion,
  shouldAnimate,
  shouldReduceMotion,
  STATIC_DROPS,
  STATIC_SIMULATION_STEPS,
} from "@/themes/aquarelle/motion";
import { MAX_STEPS_PER_FRAME } from "@/themes/aquarelle/simulation";

describe("aquarelle motion", () => {
  it("turns the animation loop off for reduced motion or a hidden tab", () => {
    expect(shouldAnimate(false, false)).toBe(true);
    expect(shouldAnimate(true, false)).toBe(false);
    expect(shouldAnimate(false, true)).toBe(false);
    expect(shouldAnimate(true, true)).toBe(false);
  });

  it("combines the in-app reduced motion preference with the system one", () => {
    expect(shouldReduceMotion(false, false)).toBe(false);
    expect(shouldReduceMotion(true, false)).toBe(true);
    expect(shouldReduceMotion(false, true)).toBe(true);
    expect(shouldReduceMotion(true, true)).toBe(true);
  });

  it("queries the reduced motion media feature", () => {
    expect(
      prefersReducedMotion((query) => {
        expect(query).toBe(PREFERS_REDUCED_MOTION_QUERY);

        return true;
      }),
    ).toBe(true);
    expect(prefersReducedMotion(() => false)).toBe(false);
    expect(prefersReducedMotion()).toBe(false);
  });

  it("throttles the backdrop repaint to 30 fps", () => {
    expect(MIN_FRAME_INTERVAL_MS).toBeCloseTo(1000 / 30, 5);
    expect(MIN_FRAME_INTERVAL_MS).toBeGreaterThanOrEqual((1000 / 60) * 2);
  });

  it("pre-simulates a fixed static frame for reduced motion", () => {
    expect(STATIC_DROPS.length).toBeGreaterThan(0);
    expect(STATIC_SIMULATION_STEPS).toBeGreaterThan(0);
    expect(STATIC_SIMULATION_STEPS).toBeLessThanOrEqual(MAX_STEPS_PER_FRAME);

    for (const drop of STATIC_DROPS) {
      expect(drop.x).toBeGreaterThanOrEqual(0);
      expect(drop.x).toBeLessThanOrEqual(1);
      expect(drop.y).toBeGreaterThanOrEqual(0);
      expect(drop.y).toBeLessThanOrEqual(1);
    }
  });
});
