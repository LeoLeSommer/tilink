import registry from "@/themes/registry.json";
import { DEFAULT_TINTS, THEMES, TINTS } from "@/themes/themeTokens";

const defaultTints = registry.defaultTints as Record<string, string>;
const fixedModes = registry.fixedModes as Record<string, string>;

describe("theme registry", () => {
  it("matches the themes and tints of the client", () => {
    expect(registry.themes).toEqual(THEMES.map((theme) => theme.id));
    expect(registry.tints).toEqual(TINTS.map((tint) => tint.id));
    expect(registry.defaultTheme).toBe("basic");
    expect(registry.defaultMode).toBe("light");
  });

  it("matches the default tints and fixed modes", () => {
    for (const theme of THEMES) {
      if (theme.tint) {
        expect(defaultTints[theme.id]).toBe(theme.tint.defaultTintId);
        expect(fixedModes[theme.id]).toBeUndefined();
        expect(DEFAULT_TINTS[theme.id as keyof typeof DEFAULT_TINTS]).toBe(
          theme.tint.defaultTintId,
        );
      } else if (theme.mode !== null) {
        expect(fixedModes[theme.id]).toBe(theme.mode);
        expect(defaultTints[theme.id]).toBeUndefined();
      } else {
        expect(defaultTints[theme.id]).toBeUndefined();
        expect(fixedModes[theme.id]).toBeUndefined();
      }
    }

    expect(defaultTints.pool).toBeUndefined();
    expect(fixedModes.pool).toBeUndefined();
    expect(defaultTints.beach).toBeUndefined();
    expect(fixedModes.beach).toBeUndefined();
    expect(defaultTints.nocturne).toBeUndefined();
    expect(fixedModes.nocturne).toBeUndefined();
  });

  it("matches the premium themes of the client", () => {
    expect(registry.premiumThemes).toEqual(
      THEMES.filter((theme) => theme.premium).map((theme) => theme.id),
    );
    expect(registry.premiumThemes).toContain("pool");
    expect(registry.premiumThemes).toContain("beach");
    expect(registry.premiumThemes).toContain("sakura");
    expect(registry.premiumThemes).toContain("nocturne");
    expect(
      THEMES.filter((theme) => !theme.premium).map((theme) => theme.id),
    ).toEqual(["basic", "dots"]);
  });
});
