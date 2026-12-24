import { cssColorToUnitRgb } from "@/themes/kit/cracks/colors";
import {
  COMPACT_SCALE,
  DESKTOP_SCALE,
  MAX_CANVAS_PIXELS,
  MAX_DPR,
  MIN_FRAME_INTERVAL_MS,
  PREFERS_REDUCED_MOTION_QUERY,
  canvasPixelSize,
  clampDpr,
  prefersReducedMotion,
  shouldAnimate,
  shouldReduceMotion,
} from "@/themes/kit/cracks/motion";
import { CRACK_SEED_COUNT, CRACKS_PARAMS } from "@/themes/kit/cracks/params";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "@/themes/kit/cracks/shaders";

describe("cracks motion and shader helpers", () => {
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

  it("clamps the DPR and renders at the compact or desktop scale", () => {
    expect(MAX_DPR).toBe(1.5);
    expect(clampDpr(1)).toBe(1);
    expect(clampDpr(2)).toBe(1.5);
    expect(clampDpr(0)).toBe(1);
    expect(clampDpr(Number.NaN)).toBe(1);
    expect(DESKTOP_SCALE).toBe(0.85);
    expect(COMPACT_SCALE).toBe(0.55);
  });

  it("computes a capped canvas backing size from the DPR and scale", () => {
    expect(canvasPixelSize(1000, 800, 1, false)).toEqual({
      width: 850,
      height: 680,
    });
    expect(canvasPixelSize(1000, 800, 1, true)).toEqual({
      width: 550,
      height: 440,
    });
    expect(canvasPixelSize(0, 0, 1, false)).toEqual({ width: 1, height: 1 });

    const capped = canvasPixelSize(2000, 1200, 3, false);

    expect(capped.width * capped.height).toBeLessThanOrEqual(MAX_CANVAS_PIXELS);
  });

  it("pins the tuned crack parameters and deterministic fronts", () => {
    expect(CRACKS_PARAMS.period).toBe(22);
    expect(CRACKS_PARAMS.maxRadius).toBe(2.35);
    expect(CRACKS_PARAMS.trail).toBe(0.92);
    expect(CRACKS_PARAMS.glow).toEqual({ light: 0.72, dark: 0.85 });
    expect(CRACKS_PARAMS.exposure).toEqual({ light: 1.35, dark: 1 });
    expect(CRACKS_PARAMS.revealFloor).toEqual({ light: 0.26, dark: 0.42 });
    expect(CRACK_SEED_COUNT).toBe(5);
    expect(new Set(CRACKS_PARAMS.seeds.map((seed) => seed.phase)).size).toBe(
      CRACK_SEED_COUNT,
    );
  });

  it("declares the crack shader uniforms and front loop", () => {
    for (const name of [
      "uRes",
      "uViewport",
      "uTime",
      "uTile",
      "uFineOffset",
      "uGlow",
      "uExposure",
      "uRevealFloor",
      "uOpacity",
      "uInk",
      "uAccent",
      "uSeeds",
      "uCoarse",
      "uFine",
    ]) {
      expect(FRAGMENT_SHADER).toContain(name);
    }

    expect(FRAGMENT_SHADER).toContain(
      `for (int index = 0; index < ${CRACK_SEED_COUNT}; index++)`,
    );
    expect(VERTEX_SHADER).toContain("gl_Position");
  });
});

describe("cracks CSS color parsing", () => {
  it("converts computed rgb, rgba, hex and color(srgb) values", () => {
    expect(cssColorToUnitRgb("rgb(62, 152, 142)")).toEqual([
      62 / 255,
      152 / 255,
      142 / 255,
    ]);
    expect(cssColorToUnitRgb("rgba(255, 45, 138, 0.4)")).toEqual([
      1,
      45 / 255,
      138 / 255,
    ]);
    expect(cssColorToUnitRgb("#ffffff")).toEqual([1, 1, 1]);
    expect(cssColorToUnitRgb("color(srgb 1 0.5 0)")).toEqual([1, 0.5, 0]);
  });

  it("rejects unsupported color strings", () => {
    expect(() => cssColorToUnitRgb("transparent-ish")).toThrow(
      /Unsupported CSS color/,
    );
  });
});
