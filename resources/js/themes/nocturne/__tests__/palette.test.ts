import {
  NOCTURNE_ACCENTS,
  NOCTURNE_DARK,
  NOCTURNE_LIGHT,
  NOCTURNE_PREVIEW_BACKDROP,
  NOCTURNE_PREVIEW_CARD,
} from "@/themes/nocturne/palette";
import { contrastRatio } from "@/themes/themeColor";
import { resolveThemeColors } from "@/themes/themeTokens";

const MODES = ["light", "dark"] as const;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

describe("nocturne palette", () => {
  it("exports the exact fixed dual-mode palettes and six accents per mode", () => {
    expect(NOCTURNE_LIGHT).toEqual({
      primary: "#8E2F44",
      neutrals: {
        background: "#F3EDE2",
        foreground: "#2A211B",
        card: "#FBF7EF",
        muted: "#E9E0D0",
        mutedForeground: "#66564A",
        border: "#D6C7B2",
        destructive: "#A83C32",
        shadow: "#3E2616",
      },
    });
    expect(NOCTURNE_DARK).toEqual({
      primary: "#D4AE6A",
      neutrals: {
        background: "#15121B",
        foreground: "#F4EDE2",
        card: "#201B29",
        muted: "#2B2436",
        mutedForeground: "#B8AB9C",
        border: "#3B3248",
        destructive: "#E58B7E",
        shadow: "#000000",
      },
    });
    expect(NOCTURNE_ACCENTS.light).toEqual([
      "#9E354B",
      "#8F6822",
      "#2E5C8F",
      "#3E6E5B",
      "#6A4B8E",
      "#A8582E",
    ]);
    expect(NOCTURNE_ACCENTS.dark).toEqual([
      "#E58596",
      "#DFB76C",
      "#86B6EA",
      "#86C7AE",
      "#BF9FE8",
      "#EC9E71",
    ]);
  });

  it.each(MODES)("derives the exact %s theme tokens", (mode) => {
    const colors = resolveThemeColors("nocturne", undefined, mode);
    const expected =
      mode === "light"
        ? {
            secondary: "#E9DAD2",
            secondaryForeground: "#482527",
            surface: "#E5D2CC",
            surfaceForeground: "#54272C",
            primaryForeground: "#F7F6F2",
          }
        : {
            secondary: "#2C2524",
            secondaryForeground: "#EBDBC0",
            surface: "#3B312B",
            surfaceForeground: "#E9D7B8",
            primaryForeground: "#14191B",
          };

    for (const [key, value] of Object.entries(expected)) {
      expect(colors[key as keyof typeof colors]).toBe(value);
    }

    for (const value of Object.values(colors)) {
      expect(value).toMatch(HEX_COLOR);
    }
  });

  it.each(MODES)(
    "keeps every body text, accent and pair contrast floor >= 4.5:1 in %s mode",
    (mode) => {
      const colors = resolveThemeColors("nocturne", undefined, mode);
      const textPairs: [string, string, string][] = [
        ["foreground/background", colors.foreground, colors.background],
        ["foreground/card", colors.foreground, colors.card],
        ["foreground/muted", colors.foreground, colors.muted],
        [
          "mutedForeground/background",
          colors.mutedForeground,
          colors.background,
        ],
        ["mutedForeground/card", colors.mutedForeground, colors.card],
        ["mutedForeground/muted", colors.mutedForeground, colors.muted],
        ["mutedForeground/surface", colors.mutedForeground, colors.surface],
        ["mutedForeground/secondary", colors.mutedForeground, colors.secondary],
        ["mutedForeground/accent", colors.mutedForeground, colors.accent],
        [
          "secondaryForeground/secondary",
          colors.secondaryForeground,
          colors.secondary,
        ],
        ["accentForeground/accent", colors.accentForeground, colors.accent],
        ["surfaceForeground/surface", colors.surfaceForeground, colors.surface],
        ["primary/primaryForeground", colors.primary, colors.primaryForeground],
        ["destructive/card", colors.destructive, colors.card],
      ];

      for (const [label, fg, bg] of textPairs) {
        expect(
          contrastRatio(fg, bg),
          `${mode} ${label}`,
        ).toBeGreaterThanOrEqual(4.5);
      }

      for (const accent of NOCTURNE_ACCENTS[mode]) {
        expect(
          contrastRatio(accent, colors.card),
          `${mode} accent ${accent} on card`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it("provides static picker preview backdrops and double-filet mock cards", () => {
    expect(NOCTURNE_PREVIEW_BACKDROP.light).not.toBe(
      NOCTURNE_PREVIEW_BACKDROP.dark,
    );
    expect(NOCTURNE_PREVIEW_BACKDROP.light).toContain("linear-gradient");
    expect(NOCTURNE_PREVIEW_BACKDROP.dark).toContain("rgb(234 164 80");

    for (const value of Object.values(NOCTURNE_PREVIEW_BACKDROP)) {
      expect(value).not.toContain("var(--");
    }

    expect(NOCTURNE_PREVIEW_CARD.light.surface).toBe("#FBF7EF");
    expect(NOCTURNE_PREVIEW_CARD.dark.surface).toBe("#201B29");
    expect(NOCTURNE_PREVIEW_CARD.light.boxShadow).toContain("inset 0 0 0 4px");
    expect(NOCTURNE_PREVIEW_CARD.dark.boxShadow).toContain("inset 0 0 0 4px");
  });
});
