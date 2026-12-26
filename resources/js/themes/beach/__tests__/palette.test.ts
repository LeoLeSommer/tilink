import {
  BEACH_ACCENTS,
  BEACH_DARK,
  BEACH_LIGHT,
  BEACH_PREVIEW_CARD,
  BEACH_SCENE_COLORS,
  beachPreviewBackdrop,
  toUnitRgb,
} from "@/themes/beach/palette";
import { BEACH_PARAMS } from "@/themes/beach/params";
import {
  canvasPixelSize,
  MAX_CANVAS_PIXELS,
  MIN_FRAME_INTERVAL_MS,
  shouldAnimate,
  STATIC_TIME,
} from "@/themes/beach/motion";
import { contrastRatio } from "@/themes/themeColor";
import { resolveThemeColors } from "@/themes/themeTokens";

const HEX_COLOR = /^#[0-9A-F]{6}$/;
const MODES = ["light", "dark"] as const;

describe("beach palette", () => {
  it("exports valid anchor palettes for both modes", () => {
    expect(BEACH_LIGHT.primary).toBe("#0F7C80");
    expect(BEACH_DARK.primary).toBe("#5BCBC3");

    for (const palette of [BEACH_LIGHT, BEACH_DARK]) {
      expect(palette.primary).toMatch(HEX_COLOR);

      for (const value of Object.values(palette.neutrals)) {
        expect(value).toMatch(HEX_COLOR);
      }
    }

    expect(BEACH_LIGHT.neutrals).toEqual({
      background: "#FBF2E7",
      foreground: "#362A24",
      card: "#FFFBF5",
      muted: "#F3E3D2",
      mutedForeground: "#725E51",
      border: "#E6D3BF",
      destructive: "#B4554B",
      shadow: "#362A24",
    });
    expect(BEACH_DARK.neutrals).toEqual({
      background: "#0F1E22",
      foreground: "#F5EAD9",
      card: "#17292E",
      muted: "#1F353B",
      mutedForeground: "#9DB0AE",
      border: "#2B454B",
      destructive: "#D98377",
      shadow: "#000000",
    });
  });

  it.each(MODES)("derives the pinned %s tokens", (mode) => {
    const colors = resolveThemeColors("beach", undefined, mode);
    const expected =
      mode === "light"
        ? {
            secondary: "#E3E6DD",
            secondaryForeground: "#2A4340",
            surface: "#DAE1D9",
            surfaceForeground: "#264C4B",
            primaryForeground: "#F7F6F2",
          }
        : {
            secondary: "#183335",
            secondaryForeground: "#CAE1D3",
            surface: "#1E4142",
            surfaceForeground: "#BFDFD1",
            primaryForeground: "#14191B",
          };

    for (const [key, value] of Object.entries(expected)) {
      expect(colors[key as keyof typeof colors]).toBe(value);
    }

    for (const value of Object.values(colors)) {
      expect(value).toMatch(HEX_COLOR);
    }
  });

  it.each(MODES)("meets the contrast floors in %s mode", (mode) => {
    const colors = resolveThemeColors("beach", undefined, mode);

    expect(
      contrastRatio(colors.background, colors.foreground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.card, colors.foreground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.card, colors.mutedForeground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.muted, colors.mutedForeground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.primary, colors.primaryForeground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.surface, colors.surfaceForeground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(colors.secondary, colors.secondaryForeground),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("ships six accents per mode", () => {
    for (const mode of MODES) {
      expect(BEACH_ACCENTS[mode]).toHaveLength(6);

      for (const accent of BEACH_ACCENTS[mode]) {
        expect(accent).toMatch(HEX_COLOR);
      }
    }

    expect(BEACH_ACCENTS.light).toEqual([
      "#E05A4A",
      "#1BA79F",
      "#C79A4B",
      "#D9738F",
      "#4E8A5B",
      "#2C5E8A",
    ]);
    expect(BEACH_ACCENTS.dark).toEqual([
      "#F08577",
      "#5BCBC3",
      "#E3BF7A",
      "#EE9AAF",
      "#7EB68B",
      "#6FA0CC",
    ]);
  });

  it("exposes the sand-and-waves scene colours for both modes", () => {
    expect(BEACH_SCENE_COLORS.light).toEqual({
      deep: "#5BCBC3",
      shallow: "#B9D8CD",
      foam: "#E8DCE2",
      sand: "#DECAC0",
      wet: "#D0B0B2",
    });
    expect(BEACH_SCENE_COLORS.dark).toEqual({
      deep: "#2F8C92",
      shallow: "#19434A",
      foam: "#C9DDD8",
      sand: "#16282C",
      wet: "#0D1A1E",
    });

    for (const colors of Object.values(BEACH_SCENE_COLORS)) {
      for (const value of Object.values(colors)) {
        expect(value).toMatch(HEX_COLOR);
      }
    }
  });

  it("builds distinct static backdrops for light and dark modes", () => {
    const light = beachPreviewBackdrop("light");
    const dark = beachPreviewBackdrop("dark");

    expect(light).toContain("linear-gradient");
    expect(dark).toContain("linear-gradient");
    expect(light).toContain("#5BCBC3");
    expect(light).toContain("#DECAC0");
    expect(dark).toContain("#2F8C92");
    expect(dark).toContain("#16282C");
    expect(dark).not.toBe(light);
  });

  it("pins the preview mock card surfaces per mode", () => {
    expect(BEACH_PREVIEW_CARD.light.surface).toContain("255, 251, 246");
    expect(BEACH_PREVIEW_CARD.dark.surface).toContain("15, 30, 34");
    expect(BEACH_PREVIEW_CARD.light.boxShadow).not.toBe(
      BEACH_PREVIEW_CARD.dark.boxShadow,
    );
  });

  it("converts colours to unit rgb for the shader", () => {
    expect(toUnitRgb("#FFFFFF")).toEqual([1, 1, 1]);
    expect(toUnitRgb("#000000")).toEqual([0, 0, 0]);
    expect(
      toUnitRgb("#0F7C80").map((value) => Number(value.toFixed(3))),
    ).toEqual([0.059, 0.486, 0.502]);
  });

  it("pins the fixed shader parameters and motion constants", () => {
    expect(BEACH_PARAMS).toMatchObject({
      period: 6,
      rise: 0.35,
      amp: 0.14,
      shore: 0.2,
      obl: 0.5,
      edge: 1,
      foam: 1,
      clouds: 1,
      depth: 0.17,
      vScale: 5.5,
      vOpacity: 0.85,
      vWidth: 0.07,
      vStretch: 3.5,
      vSpeed: 0.6,
      warp: 0.6,
      wet: 1,
      grain: 0.015,
      speed: 1,
    });
    expect(MIN_FRAME_INTERVAL_MS).toBe(1000 / 30);
    expect(STATIC_TIME).toBe(2.1);
  });

  it("clamps dpr, applies the compact scale and caps total pixels", () => {
    expect(canvasPixelSize(100, 100, 3, false)).toEqual({
      width: 200,
      height: 200,
    });
    expect(canvasPixelSize(100, 100, 0, false)).toEqual({
      width: 100,
      height: 100,
    });
    expect(canvasPixelSize(1000, 500, 1, true)).toEqual({
      width: 600,
      height: 300,
    });

    const capped = canvasPixelSize(1000, 1000, 2, false);

    expect(capped.width * capped.height).toBeLessThanOrEqual(MAX_CANVAS_PIXELS);
    expect(capped.width).toBe(capped.height);
    expect(capped.width).toBeLessThan(2000);
  });

  it("only animates when motion is allowed and the document is visible", () => {
    expect(shouldAnimate(false, false)).toBe(true);
    expect(shouldAnimate(true, false)).toBe(false);
    expect(shouldAnimate(false, true)).toBe(false);
    expect(shouldAnimate(true, true)).toBe(false);
  });
});
