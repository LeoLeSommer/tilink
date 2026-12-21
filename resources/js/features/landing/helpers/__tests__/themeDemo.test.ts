import { describe, expect, it } from "vitest";

import {
  THEME_DOCK_INTERACTIVE_AT,
  THEME_DOCK_VISIBLE_AT,
  themeDemoTheme,
} from "@/features/landing/helpers/themeDemo";

describe("themeDemoTheme", () => {
  it("returns the initial theme before the aquarelle threshold", () => {
    expect(themeDemoTheme(0, false, "sakura")).toBe("basic");
    expect(themeDemoTheme(0.15, false, "sakura")).toBe("basic");
  });

  it("cycles through aquarelle, cloud and sakura", () => {
    expect(themeDemoTheme(0.16, false, "basic")).toBe("aquarelle");
    expect(themeDemoTheme(0.33, false, "basic")).toBe("aquarelle");
    expect(themeDemoTheme(0.34, false, "basic")).toBe("cloud");
    expect(themeDemoTheme(0.51, false, "basic")).toBe("cloud");
    expect(themeDemoTheme(0.52, false, "basic")).toBe("sakura");
    expect(themeDemoTheme(1, false, "basic")).toBe("sakura");
  });

  it("rewinds when scrolling back while untouched", () => {
    expect(
      [0, 0.2, 0.4, 0.6].map((progress) =>
        themeDemoTheme(progress, false, "basic"),
      ),
    ).toEqual(["basic", "aquarelle", "cloud", "sakura"]);

    expect(
      [0.6, 0.4, 0.2, 0].map((progress) =>
        themeDemoTheme(progress, false, "sakura"),
      ),
    ).toEqual(["sakura", "cloud", "aquarelle", "basic"]);
  });

  it("keeps the manual theme at any progress once touched", () => {
    for (const progress of [0, 0.2, 0.35, 0.52, 0.8, 1]) {
      expect(themeDemoTheme(progress, true, "hippie")).toBe("hippie");
    }
  });

  it("shows the dock before accepting input", () => {
    expect(THEME_DOCK_VISIBLE_AT).toBe(0.64);
    expect(THEME_DOCK_INTERACTIVE_AT).toBe(0.7);
    expect(THEME_DOCK_VISIBLE_AT).toBeLessThan(THEME_DOCK_INTERACTIVE_AT);
  });
});
