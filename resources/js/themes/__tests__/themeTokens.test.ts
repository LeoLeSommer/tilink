import { CLOUD_PRIMARY } from "@/themes/cloud/palette";
import { SAKURA_PRIMARY } from "@/themes/sakura/palette";
import { contrastRatio } from "@/themes/themeColor";
import {
  DEFAULT_MODE,
  DEFAULT_THEME_ID,
  DEFAULT_TINTS,
  deriveHueTint,
  getTheme,
  getTint,
  isThemeId,
  isTintHue,
  isTintId,
  resolveThemeColors,
  resolveThemeMode,
  THEMES,
  TINTS,
  toCssVariables,
  type ThemeColors,
  type ThemeMode,
} from "@/themes/themeTokens";

const HEX_COLOR = /^#[0-9A-F]{6}$/;

const MODES: readonly ThemeMode[] = ["light", "dark"];

const BODY_TEXT_BACKGROUNDS = [
  "background",
  "card",
  "popover",
  "surface",
  "muted",
  "secondary",
  "accent",
] as const;

const TINT_THEMES = THEMES.filter((theme) => theme.tint !== null);
const FIXED_THEMES = THEMES.filter(
  (theme) => theme.tint === null && theme.mode !== null,
);
const DUAL_MODE_THEMES = THEMES.filter(
  (theme) => theme.tint === null && theme.mode === null,
);

describe("theme tokens", () => {
  it.each(THEMES.map((theme) => theme.id))(
    "keeps muted body text at WCAG AA contrast on every surface for %s",
    (themeId) => {
      const theme = getTheme(themeId);

      for (const mode of MODES) {
        const samples: ThemeColors[] = [];

        if (theme.tint) {
          for (const tint of TINTS) {
            samples.push(resolveThemeColors(theme.id, tint.id, mode));
          }

          for (let hue = 0; hue < 360; hue += 1) {
            samples.push(resolveThemeColors(theme.id, undefined, mode, hue));
          }
        } else {
          samples.push(resolveThemeColors(theme.id, undefined, mode));
        }

        for (const colors of samples) {
          for (const background of BODY_TEXT_BACKGROUNDS) {
            expect(
              contrastRatio(colors.mutedForeground, colors[background]),
              `${themeId} ${mode} ${background}`,
            ).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    },
  );

  it("exposes a default theme that exists", () => {
    expect(isThemeId(DEFAULT_THEME_ID)).toBe(true);
    expect(isTintId(DEFAULT_TINTS[DEFAULT_THEME_ID])).toBe(true);
  });

  it.each(TINT_THEMES.map((theme) => theme.id))(
    "resolves every tint in both modes for %s",
    (themeId) => {
      for (const mode of MODES) {
        for (const tint of TINTS) {
          const colors = resolveThemeColors(themeId, tint.id, mode);

          for (const value of Object.values(colors)) {
            expect(value).toMatch(HEX_COLOR);
          }

          expect(colors.primary).toBe(getTint(tint.id)[mode]);
          expect(colors.ring).toBe(colors.primary);
          expect(
            contrastRatio(colors.primary, colors.primaryForeground),
          ).toBeGreaterThanOrEqual(3);
          expect(
            contrastRatio(colors.background, colors.foreground),
          ).toBeGreaterThanOrEqual(4.5);

          const cssVariables = toCssVariables(colors);

          for (const value of Object.values(cssVariables)) {
            expect(value).toMatch(HEX_COLOR);
          }
        }
      }
    },
  );

  it.each(FIXED_THEMES.map((theme) => theme.id))(
    "resolves the fixed palette for %s whatever tint and mode are passed",
    (themeId) => {
      const colors = resolveThemeColors(themeId);
      const primary =
        themeId === "pop-punk"
          ? getTint("rose").dark
          : themeId === "cloud"
            ? CLOUD_PRIMARY
            : themeId === "sakura"
              ? SAKURA_PRIMARY
              : getTint("amber").light;

      expect(resolveThemeColors(themeId, "ocean", "light")).toEqual(colors);
      expect(resolveThemeColors(themeId, "ocean", "dark")).toEqual(colors);
      expect(colors.primary).toBe(primary);
      expect(colors.ring).toBe(colors.primary);
      expect(
        contrastRatio(colors.primary, colors.primaryForeground),
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(colors.background, colors.foreground),
      ).toBeGreaterThanOrEqual(4.5);

      for (const value of Object.values(colors)) {
        expect(value).toMatch(HEX_COLOR);
      }
    },
  );

  it.each(DUAL_MODE_THEMES.map((theme) => theme.id))(
    "resolves the mode palette for %s and ignores tint and hue",
    (themeId) => {
      for (const mode of MODES) {
        const colors = resolveThemeColors(themeId, undefined, mode);
        const otherMode = mode === "light" ? "dark" : "light";

        expect(resolveThemeColors(themeId, "ocean", mode)).toEqual(colors);
        expect(resolveThemeColors(themeId, "ocean", mode, 210)).toEqual(colors);
        expect(resolveThemeColors(themeId, undefined, mode, 40)).toEqual(
          colors,
        );
        expect(resolveThemeColors(themeId, undefined, otherMode)).not.toEqual(
          colors,
        );
        expect(resolveThemeMode(themeId, mode)).toBe(mode);
        expect(colors.ring).toBe(colors.primary);
        expect(
          contrastRatio(colors.primary, colors.primaryForeground),
        ).toBeGreaterThanOrEqual(3);
        expect(
          contrastRatio(colors.background, colors.foreground),
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(colors.muted, colors.mutedForeground),
        ).toBeGreaterThanOrEqual(4.5);

        for (const value of Object.values(colors)) {
          expect(value).toMatch(HEX_COLOR);
        }
      }
    },
  );

  it("keeps tint, mode and wallpaper as parameters of the themes that declare them", () => {
    expect(DEFAULT_TINTS).toEqual({
      basic: "sage",
      dots: "ocean",
      stripes: "plum",
      cracks: "terracotta",
      aquarelle: "plum",
    });
    expect(getTheme("pop-punk").tint).toBeNull();
    expect(getTheme("hippie").tint).toBeNull();
    expect(getTheme("cloud").tint).toBeNull();
    expect(getTheme("aquarelle").tint).toEqual({ defaultTintId: "plum" });
    expect(getTheme("pool").tint).toBeNull();
    expect(getTheme("beach").tint).toBeNull();
    expect(getTheme("sakura").tint).toBeNull();
    expect(getTheme("nocturne").tint).toBeNull();

    expect(getTheme("basic").mode).toBeNull();
    expect(getTheme("dots").mode).toBeNull();
    expect(getTheme("stripes").mode).toBeNull();
    expect(getTheme("cracks").mode).toBeNull();
    expect(getTheme("aquarelle").mode).toBeNull();
    expect(getTheme("pool").mode).toBeNull();
    expect(getTheme("beach").mode).toBeNull();
    expect(getTheme("cloud").mode).toBe("light");
    expect(getTheme("sakura").mode).toBe("light");

    expect(getTheme("basic").wallpaper).toBe(true);
    expect(getTheme("dots").wallpaper).toBe(false);
    expect(getTheme("stripes").wallpaper).toBe(false);
    expect(getTheme("cracks").wallpaper).toBe(false);
    expect(getTheme("pop-punk").wallpaper).toBe(false);
    expect(getTheme("hippie").wallpaper).toBe(false);
    expect(getTheme("aquarelle").wallpaper).toBe(false);
    expect(getTheme("pool").wallpaper).toBe(false);
    expect(getTheme("beach").wallpaper).toBe(false);
    expect(getTheme("nocturne").wallpaper).toBe(false);
    expect(getTheme("cloud").wallpaper).toBe(false);
    expect(getTheme("cloud").premium).toBe(true);
    expect(getTheme("sakura").wallpaper).toBe(false);
    expect(getTheme("sakura").premium).toBe(true);
  });

  it("registers cloud as a premium fixed-palette theme", () => {
    expect(isThemeId("cloud")).toBe(true);
    expect(getTheme("cloud").premium).toBe(true);
    expect(getTheme("cloud").accents).toBe(6);
    expect(getTheme("cloud").tint).toBeNull();
    expect(getTheme("cloud").mode).toBe("light");
    expect(getTheme("cloud").wallpaper).toBe(false);
  });

  it("registers sakura as a premium fixed-palette theme", () => {
    expect(isThemeId("sakura")).toBe(true);
    expect(getTheme("sakura").premium).toBe(true);
    expect(getTheme("sakura").accents).toBe(6);
    expect(getTheme("sakura").tint).toBeNull();
    expect(getTheme("sakura").mode).toBe("light");
    expect(getTheme("sakura").wallpaper).toBe(false);
  });

  it("registers nocturne as a premium dual-mode fixed-palette theme", () => {
    const nocturne = getTheme("nocturne");

    expect(isThemeId("nocturne")).toBe(true);
    expect(nocturne.premium).toBe(true);
    expect(nocturne.accents).toBe(6);
    expect(nocturne.tint).toBeNull();
    expect(nocturne.mode).toBeNull();
    expect(nocturne.wallpaper).toBe(false);
    expect(
      "palettes" in nocturne ? Object.keys(nocturne.palettes).sort() : [],
    ).toEqual(["dark", "light"]);

    const light = resolveThemeColors("nocturne", undefined, "light");
    const dark = resolveThemeColors("nocturne", undefined, "dark");

    expect(light.primary).toBe("#8E2F44");
    expect(dark.primary).toBe("#D4AE6A");
    expect(light.background).toBe("#F3EDE2");
    expect(dark.background).toBe("#15121B");
    expect(light).not.toEqual(dark);
    expect(resolveThemeColors("nocturne", "ocean", "dark")).toEqual(dark);
    expect(resolveThemeMode("nocturne", "dark")).toBe("dark");
  });

  it("registers aquarelle as a premium tintable theme", () => {
    expect(isThemeId("aquarelle")).toBe(true);
    expect(getTheme("aquarelle").premium).toBe(true);
    expect(getTheme("aquarelle").accents).toBe(1);
    expect(getTheme("aquarelle").tint).toEqual({ defaultTintId: "plum" });
    expect(getTheme("aquarelle").mode).toBeNull();
    expect(getTheme("aquarelle").wallpaper).toBe(false);
  });

  it("registers pool as a premium dual-mode fixed-palette theme", () => {
    expect(isThemeId("pool")).toBe(true);
    expect(getTheme("pool").premium).toBe(true);
    expect(getTheme("pool").accents).toBe(6);
    expect(getTheme("pool").tint).toBeNull();
    expect(getTheme("pool").mode).toBeNull();
    expect(getTheme("pool").wallpaper).toBe(false);

    const light = resolveThemeColors("pool", undefined, "light");
    const dark = resolveThemeColors("pool", undefined, "dark");

    expect(light.primary).toBe("#0E8496");
    expect(dark.primary).toBe("#4FD3E1");
    expect(light.background).toBe("#DFF6F4");
    expect(dark.background).toBe("#06202B");
    expect(light).not.toEqual(dark);
  });

  it("registers beach as a premium fixed dual-mode theme", () => {
    const beach = getTheme("beach");

    expect(isThemeId("beach")).toBe(true);
    expect(beach.premium).toBe(true);
    expect(beach.accents).toBe(6);
    expect(beach.tint).toBeNull();
    expect(beach.mode).toBeNull();
    expect(beach.wallpaper).toBe(false);
    expect(
      "palettes" in beach ? Object.keys(beach.palettes).sort() : [],
    ).toEqual(["dark", "light"]);

    const light = resolveThemeColors("beach", undefined, "light");
    const dark = resolveThemeColors("beach", undefined, "dark");

    expect(light.primary).toBe("#0F7C80");
    expect(light.background).toBe("#FBF2E7");
    expect(dark.primary).toBe("#5BCBC3");
    expect(dark.background).toBe("#0F1E22");
    expect(light).not.toEqual(dark);

    for (const mode of MODES) {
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
    }
  });

  it("exposes the accent palette size per theme", () => {
    expect(getTheme("basic").accents).toBe(1);
    expect(getTheme("dots").accents).toBe(1);
    expect(getTheme("stripes").accents).toBe(1);
    expect(getTheme("cracks").accents).toBe(1);
    expect(getTheme("aquarelle").accents).toBe(1);
    expect(getTheme("cloud").accents).toBe(6);
    expect(getTheme("pop-punk").accents).toBe(6);
    expect(getTheme("hippie").accents).toBe(6);
    expect(getTheme("pool").accents).toBe(6);
    expect(getTheme("beach").accents).toBe(6);
    expect(getTheme("sakura").accents).toBe(6);
    expect(getTheme("nocturne").accents).toBe(6);
  });

  it("resolves the mode from the theme when it is fixed", () => {
    expect(resolveThemeMode("basic", "light")).toBe("light");
    expect(resolveThemeMode("basic", "dark")).toBe("dark");
    expect(resolveThemeMode("dots", "dark")).toBe("dark");
    expect(resolveThemeMode("stripes", "dark")).toBe("dark");
    expect(resolveThemeMode("cracks", "light")).toBe("light");
    expect(resolveThemeMode("aquarelle", "dark")).toBe("dark");
    expect(resolveThemeMode("pop-punk", "light")).toBe("dark");
    expect(resolveThemeMode("hippie", "dark")).toBe("light");
    expect(resolveThemeMode("pool", "light")).toBe("light");
    expect(resolveThemeMode("pool", "dark")).toBe("dark");
    expect(resolveThemeMode("beach", "light")).toBe("light");
    expect(resolveThemeMode("beach", "dark")).toBe("dark");
    expect(resolveThemeMode("nocturne", "light")).toBe("light");
    expect(resolveThemeMode("nocturne", "dark")).toBe("dark");
    expect(resolveThemeMode("cloud", "dark")).toBe("light");
    expect(resolveThemeMode("sakura", "dark")).toBe("light");
  });

  it("defaults to the light mode", () => {
    expect(DEFAULT_MODE).toBe("light");
    expect(resolveThemeColors("basic", "sage")).toEqual(
      resolveThemeColors("basic", "sage", "light"),
    );
  });

  it("ships fixed-palette themes with their own base colors", () => {
    const light = resolveThemeColors("basic", "sage", "light");
    const popPunk = resolveThemeColors("pop-punk");
    const hippie = resolveThemeColors("hippie");
    const cloud = resolveThemeColors("cloud");

    expect(getTheme("pop-punk").mode).toBe("dark");
    expect(getTheme("hippie").mode).toBe("light");
    expect(getTheme("cloud").mode).toBe("light");

    expect(popPunk.background).not.toBe(light.background);
    expect(popPunk.background).not.toBe(hippie.background);
    expect(hippie.background).not.toBe(light.background);
    expect(cloud.background).not.toBe(light.background);
    expect(cloud.background).not.toBe(hippie.background);
    expect(
      contrastRatio(popPunk.background, popPunk.foreground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(hippie.background, hippie.foreground),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(cloud.background, cloud.foreground),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("reuses the basic bases for the texture themes", () => {
    for (const mode of MODES) {
      expect(resolveThemeColors("dots", "ocean", mode)).toEqual(
        resolveThemeColors("basic", "ocean", mode),
      );
      expect(resolveThemeColors("stripes", "plum", mode)).toEqual(
        resolveThemeColors("basic", "plum", mode),
      );
      expect(resolveThemeColors("cracks", "terracotta", mode)).toEqual(
        resolveThemeColors("basic", "terracotta", mode),
      );
      expect(resolveThemeColors("aquarelle", "plum", mode)).toEqual(
        resolveThemeColors("basic", "plum", mode),
      );
    }
  });

  it("keeps the light and dark neutral bases distinct", () => {
    const light = resolveThemeColors("basic", "sage", "light");
    const dark = resolveThemeColors("basic", "sage", "dark");

    expect(light.background).not.toBe(dark.background);
    expect(light.foreground).not.toBe(dark.foreground);
    expect(light.card).not.toBe(dark.card);
    expect(
      contrastRatio(dark.background, dark.foreground),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("moves accent tokens with the tint without touching neutrals", () => {
    const sage = resolveThemeColors("basic", "sage", "light");
    const ocean = resolveThemeColors("basic", "ocean", "light");

    expect(ocean.primary).not.toBe(sage.primary);
    expect(ocean.surface).not.toBe(sage.surface);
    expect(ocean.secondary).not.toBe(sage.secondary);
    expect(ocean.background).toBe(sage.background);
    expect(ocean.foreground).toBe(sage.foreground);
  });

  it("validates theme and tint ids", () => {
    expect(isThemeId("basic")).toBe(true);
    expect(isThemeId("pop-punk")).toBe(true);
    expect(isThemeId("hippie")).toBe(true);
    expect(isThemeId("pool")).toBe(true);
    expect(isThemeId("basic-light")).toBe(false);
    expect(isThemeId("basic-dark")).toBe(false);
    expect(isThemeId("unknown")).toBe(false);
    expect(isTintId("ocean")).toBe(true);
    expect(isTintId("unknown")).toBe(false);
  });

  it("derives a readable hue tint for every hue in both modes", () => {
    for (const mode of MODES) {
      for (let hue = 0; hue <= 359; hue += 1) {
        const colors = resolveThemeColors("basic", undefined, mode, hue);

        for (const value of Object.values(colors)) {
          expect(value).toMatch(HEX_COLOR);
        }

        expect(colors.primary).toBe(deriveHueTint(hue, mode));
        expect(colors.ring).toBe(colors.primary);
        expect(
          contrastRatio(colors.primary, colors.primaryForeground),
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("lets a valid hue override the preset tint on tintable themes", () => {
    const preset = resolveThemeColors("basic", "ocean", "light");
    const custom = resolveThemeColors("basic", "ocean", "light", 40);

    expect(custom.primary).toBe(deriveHueTint(40, "light"));
    expect(custom.primary).not.toBe(preset.primary);
    expect(resolveThemeColors("dots", undefined, "dark", 40).primary).toBe(
      deriveHueTint(40, "dark"),
    );
  });

  it("ignores hues on fixed-palette themes and invalid hue values", () => {
    expect(resolveThemeColors("pop-punk", undefined, "light", 40)).toEqual(
      resolveThemeColors("pop-punk"),
    );
    expect(resolveThemeColors("hippie", undefined, "dark", 40)).toEqual(
      resolveThemeColors("hippie"),
    );
    expect(resolveThemeColors("pool", undefined, "light", 40)).toEqual(
      resolveThemeColors("pool", undefined, "light"),
    );
    expect(resolveThemeColors("pool", undefined, "dark", 40)).toEqual(
      resolveThemeColors("pool", undefined, "dark"),
    );
    expect(resolveThemeColors("basic", "sage", "light", -1)).toEqual(
      resolveThemeColors("basic", "sage", "light"),
    );
    expect(resolveThemeColors("basic", "sage", "light", 360)).toEqual(
      resolveThemeColors("basic", "sage", "light"),
    );
    expect(resolveThemeColors("basic", "sage", "light", 12.5)).toEqual(
      resolveThemeColors("basic", "sage", "light"),
    );
  });

  it("validates tint hues as integers between 0 and 359", () => {
    expect(isTintHue(0)).toBe(true);
    expect(isTintHue(359)).toBe(true);
    expect(isTintHue(-1)).toBe(false);
    expect(isTintHue(360)).toBe(false);
    expect(isTintHue(12.5)).toBe(false);
    expect(isTintHue("120")).toBe(false);
    expect(isTintHue(undefined)).toBe(false);
  });
});
