import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  activeRibbonSpecs,
  advanceSceneTime,
  COMPACT_RIBBON_IDS,
  MAX_DPR,
  MAX_FRAME_DELTA,
  MIN_FRAME_INTERVAL_MS,
  moteParams,
  NOCTURNE_HALO_STYLES,
  NOCTURNE_INK_COLORS,
  POT_H,
  POT_W,
  RIBBON_SPECS,
  ribbonOpacity,
  ribbonPose,
  SPEED_FACTOR,
  STATIC_TIME,
} from "@/themes/nocturne/params";
import {
  canvasPixelSize,
  clampDpr,
  PREFERS_REDUCED_MOTION_QUERY,
  prefersReducedMotion,
  shouldAnimate,
} from "@/themes/nocturne/scene/motion";
import {
  FRAGMENT_SHADER,
  VERTEX_SHADER,
} from "@/themes/nocturne/scene/shaders";

const SCENE_DIR = join(
  process.cwd(),
  "resources",
  "js",
  "themes",
  "nocturne",
  "scene",
);

describe("nocturne frozen params and scene clock", () => {
  it("pins the 0.2x speed factor, static time and frame constants", () => {
    expect(SPEED_FACTOR).toBe(0.2);
    expect(STATIC_TIME).toBe(1.7);
    expect(MAX_FRAME_DELTA).toBe(0.1);
    expect(MIN_FRAME_INTERVAL_MS).toBeCloseTo(1000 / 30, 5);
    expect(MAX_DPR).toBe(2);
    expect(POT_W).toBe(1024);
    expect(POT_H).toBe(256);
    expect(Object.isFrozen(RIBBON_SPECS)).toBe(true);
  });

  it("advances scene time by dt * SPEED_FACTOR with dt clamped to MAX_FRAME_DELTA", () => {
    expect(advanceSceneTime(STATIC_TIME, 0.1)).toBeCloseTo(1.72, 10);
    expect(advanceSceneTime(0, 1)).toBeCloseTo(0.02, 10);
    expect(advanceSceneTime(0, MAX_FRAME_DELTA)).toBeCloseTo(0.02, 10);
    expect(advanceSceneTime(1, -3)).toBe(1);
    expect(advanceSceneTime(1, Number.NaN)).toBe(1);
  });

  it("declares 3 far and 5 mid ribbons with the settled compact subset", () => {
    expect(RIBBON_SPECS).toHaveLength(8);
    expect(RIBBON_SPECS.filter((s) => s.depth === "far")).toHaveLength(3);
    expect(RIBBON_SPECS.filter((s) => s.depth === "mid")).toHaveLength(5);
    expect(RIBBON_SPECS.every((spec) => Object.isFrozen(spec))).toBe(true);

    for (const spec of RIBBON_SPECS) {
      expect(Math.abs(spec.flowRate)).toBeGreaterThanOrEqual(0.05);
      expect(Math.abs(spec.flowRate)).toBeLessThanOrEqual(0.068);
    }

    expect(activeRibbonSpecs(false)).toHaveLength(8);
    expect(activeRibbonSpecs(true).map((s) => s.id)).toEqual([
      "f0",
      "m0",
      "m2",
      "m3",
      "m4",
    ]);
    expect([...COMPACT_RIBBON_IDS]).toEqual(["m0", "m2", "m3", "m4", "f0"]);
  });

  it("pins ink and halo colors per depth and mode without paper/rays", () => {
    expect(NOCTURNE_INK_COLORS).toEqual({
      light: { far: "#6a533e", mid: "#2c1d11" },
      dark: { far: "#e7c78d", mid: "#fbe4b8" },
    });
    expect(NOCTURNE_HALO_STYLES).toEqual({
      light: { color: "rgba(252, 247, 236, 0.92)", blur: 5 },
      dark: { color: "rgba(11, 7, 14, 0.88)", blur: 6 },
    });

    const spec = RIBBON_SPECS[0];

    expect(ribbonOpacity(spec, "light")).toBe(spec.opL);
    expect(ribbonOpacity(spec, "dark")).toBe(spec.opD);
    expect(ribbonPose(spec, STATIC_TIME, 1280, 900)).toEqual(
      ribbonPose(spec, STATIC_TIME, 1280, 900),
    );
    expect(ribbonPose(spec, STATIC_TIME, 1280, 900)).not.toEqual(
      ribbonPose(spec, STATIC_TIME + 1, 1280, 900),
    );
  });

  it("generates at most 20 (12 compact) deterministic candle-dust motes", () => {
    expect(moteParams(false)).toHaveLength(20);
    expect(moteParams(true)).toHaveLength(12);
    expect(moteParams(true)).toEqual(moteParams(true));

    for (const m of moteParams(true)) {
      expect(m.sizePx).toBeGreaterThanOrEqual(4);
      expect(m.sizePx).toBeLessThanOrEqual(10);
      expect(m.leftPct).toBeGreaterThan(0);
      expect(m.leftPct).toBeLessThan(100);
    }
  });
});

describe("nocturne scene motion and GL pipeline", () => {
  it("animates only when motion is allowed, visible and in view", () => {
    expect(shouldAnimate(false, false, true)).toBe(true);
    expect(shouldAnimate(true, false, true)).toBe(false);
    expect(shouldAnimate(false, true, true)).toBe(false);
    expect(shouldAnimate(false, false, false)).toBe(false);
  });

  it("caps DPR at 2 and sizes the backing store at full DPR resolution", () => {
    expect(clampDpr(3)).toBe(2);
    expect(clampDpr(1.5)).toBe(1.5);
    expect(clampDpr(0)).toBe(1);
    expect(clampDpr(Number.NaN)).toBe(1);
    expect(canvasPixelSize(390, 844, 3)).toEqual({
      width: 780,
      height: 1688,
    });
    expect(canvasPixelSize(0, 0, 2)).toEqual({ width: 1, height: 1 });
    expect(
      prefersReducedMotion((query) => {
        expect(query).toBe(PREFERS_REDUCED_MOTION_QUERY);

        return true;
      }),
    ).toBe(true);
  });

  it("uses a slope-limited travelling wave shader with bounded shimmer and feathered ends", () => {
    expect(VERTEX_SHADER).toContain("0.54 *");
    expect(VERTEX_SHADER).toContain("uSpan");
    expect(VERTEX_SHADER).toContain("uScroll");
    expect(VERTEX_SHADER).toContain("vLight = 0.88 + 0.12");
    expect(VERTEX_SHADER).toContain("vFade = smoothstep(0.0, 0.08, u)");
    expect(VERTEX_SHADER).not.toContain("uLightRelief");
    expect(FRAGMENT_SHADER).toContain("texture2D(uTex, vUV)");
    expect(FRAGMENT_SHADER).toContain("uOpacity");
    expect(FRAGMENT_SHADER).toContain("vFade");
  });

  it("implements POT REPEAT mipmaps, anisotropy, premultiplied alpha and GL cleanup in the renderer", () => {
    const source = readFileSync(join(SCENE_DIR, "renderer.ts"), "utf8");

    expect(source).toContain("gl.TEXTURE_WRAP_S, gl.REPEAT");
    expect(source).toContain("gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE");
    expect(source).toContain("gl.LINEAR_MIPMAP_LINEAR");
    expect(source).toContain("gl.generateMipmap");
    expect(source).toContain("EXT_texture_filter_anisotropic");
    expect(source).toContain("gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true");
    expect(source).toContain("gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)");
    expect(source).toContain("gl.deleteTexture");
    expect(source).toContain("gl.deleteBuffer");
    expect(source).toContain("gl.deleteProgram");
    expect(source).toContain("WEBGL_lose_context");
  });

  it("bakes transparent ink-only two-pass halo tiles and follows kit/cracks lifecycle", () => {
    const bake = readFileSync(join(SCENE_DIR, "bake.ts"), "utf8");
    const scene = readFileSync(join(SCENE_DIR, "NocturneScene.tsx"), "utf8");

    expect(bake).toContain("POT_W");
    expect(bake).toContain("POT_H");
    expect(bake).toContain("ctx.shadowBlur = halo.blur");
    expect(bake).toContain("ctx.shadowBlur = 0");
    expect(bake).not.toContain("bakeRays");
    expect(bake).not.toContain("createLinearGradient");

    const css = readFileSync(
      join(process.cwd(), "resources", "js", "themes", "nocturne", "theme.css"),
      "utf8",
    ).replace(/\s+/g, " ");
    expect(css).toContain("#000 0%, #000 45%");
    expect(css).not.toContain("#000 0%, transparent 76%");
    expect(css).toContain(
      '[data-mode="dark"][data-theme="nocturne"] .theme-card-body { border-color: color-mix(in srgb, var(--primary) 42%, transparent);',
    );

    expect(scene).toContain("IntersectionObserver");
    expect(scene).toContain("visibilitychange");
    expect(scene).toContain("webglcontextlost");
    expect(scene).toContain("STATIC_TIME");
    expect(scene).toContain("premultipliedAlpha: true");
    expect(scene).not.toContain("window.__nocturne");
    expect(scene).not.toContain("setSpeedFactor");
    expect(scene).not.toContain("speedSlider");
  });
});
