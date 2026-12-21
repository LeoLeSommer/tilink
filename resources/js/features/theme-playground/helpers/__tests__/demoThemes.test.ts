import { describe, expect, it } from "vitest";

import {
  INITIAL_DEMO_STATE,
  resolveDemoState,
} from "@/features/theme-playground";
import { deriveHueTint, resolveThemeColors } from "@/themes/themeTokens";

describe("theme playground demo state", () => {
  it("starts on Basic, sage and light with the theme-default tint", () => {
    const resolved = resolveDemoState(INITIAL_DEMO_STATE);

    expect(resolved.theme.id).toBe("basic");
    expect(resolved.resolvedMode).toBe("light");
    expect(resolved.resolvedTint).toEqual({ tintId: "sage" });
    expect(resolved.colors).toEqual(
      resolveThemeColors("basic", "sage", "light"),
    );
    expect(resolved.tintable).toBe(true);
    expect(resolved.fixedMode).toBe(false);
  });

  it("uses each theme's default tint until the visitor touches a tint", () => {
    const aquarelle = resolveDemoState({
      ...INITIAL_DEMO_STATE,
      themeId: "aquarelle",
    });

    expect(aquarelle.resolvedTint).toEqual({ tintId: "plum" });

    const touched = resolveDemoState({
      ...INITIAL_DEMO_STATE,
      themeId: "aquarelle",
      tintTouched: true,
      tintId: "ocean",
    });

    expect(touched.resolvedTint).toEqual({ tintId: "ocean" });
  });

  it("shares a custom hue across tintable themes and ignores it on fixed palettes", () => {
    const aquarelle = resolveDemoState({
      ...INITIAL_DEMO_STATE,
      themeId: "aquarelle",
      tintTouched: true,
      hue: 210,
      mode: "dark",
    });

    expect(aquarelle.resolvedMode).toBe("dark");
    expect(aquarelle.resolvedTint).toEqual({ hue: 210 });
    expect(aquarelle.colors.primary).toBe(deriveHueTint(210, "dark"));

    const hippie = resolveDemoState({
      ...INITIAL_DEMO_STATE,
      themeId: "hippie",
      tintTouched: true,
      tintId: "ocean",
      hue: 210,
      mode: "dark",
    });

    expect(hippie.resolvedMode).toBe("light");
    expect(hippie.resolvedTint).toEqual({});
    expect(hippie.tintable).toBe(false);
    expect(hippie.fixedMode).toBe(true);
    expect(hippie.colors).toEqual(resolveThemeColors("hippie"));
  });
});
