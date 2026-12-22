import {
  MIN_FRAME_INTERVAL_MS,
  PREFERS_REDUCED_MOTION_QUERY,
  canvasPixelSize,
  clampDpr,
  COMPACT_DETAIL,
  DESKTOP_DETAIL,
  MAX_DPR,
  prefersReducedMotion,
  renderDetail,
  shouldAnimate,
  shouldReduceMotion,
} from "@/themes/pool/motion";
import { POOL_PARAMS } from "@/themes/pool/params";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "@/themes/pool/shaders";

describe("pool motion and shader helpers", () => {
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

  it("clamps the DPR and renders at the compact or desktop detail", () => {
    expect(MAX_DPR).toBe(1.5);
    expect(clampDpr(1)).toBe(1);
    expect(clampDpr(2)).toBe(1.5);
    expect(clampDpr(3)).toBe(1.5);
    expect(clampDpr(0)).toBe(1);
    expect(clampDpr(Number.NaN)).toBe(1);

    expect(renderDetail(false)).toBe(DESKTOP_DETAIL);
    expect(renderDetail(true)).toBe(COMPACT_DETAIL);
    expect(DESKTOP_DETAIL).toBe(0.8);
    expect(COMPACT_DETAIL).toBe(0.55);
  });

  it("computes the canvas backing size from the DPR and detail", () => {
    expect(canvasPixelSize(1000, 800, 1, false)).toEqual({
      width: 800,
      height: 640,
    });
    expect(canvasPixelSize(1000, 800, 1, true)).toEqual({
      width: 550,
      height: 440,
    });
    expect(canvasPixelSize(1000, 800, 3, false)).toEqual({
      width: 1200,
      height: 960,
    });
    expect(canvasPixelSize(0, 0, 1, false)).toEqual({ width: 1, height: 1 });
  });

  it("pins the tuned caustic constants", () => {
    expect(POOL_PARAMS.scale).toBe(7.2);
    expect(POOL_PARAMS.warp).toBe(0.42);
    expect(POOL_PARAMS.sharp).toBe(9);
    expect(POOL_PARAMS.glow).toEqual({ light: 0.76, dark: 0.66 });
    expect(POOL_PARAMS.soft).toBe(0.3);
    expect(POOL_PARAMS.tile).toBe(0.18);
    expect(POOL_PARAMS.timeAdvance).toBe(0.62);
    expect(POOL_PARAMS.staticTime).toBe(23.4);
  });

  it("declares the caustic shader uniforms", () => {
    for (const name of [
      "uRes",
      "uT",
      "uScale",
      "uWarp",
      "uSharp",
      "uGlow",
      "uSoft",
      "uTile",
      "uWater",
      "uDeep",
      "uLight",
    ]) {
      expect(FRAGMENT_SHADER).toContain(name);
    }

    expect(FRAGMENT_SHADER).toContain("for (int n = 0; n < 5; n++)");
    expect(VERTEX_SHADER).toContain("gl_Position");
  });
});
