import { describe, expect, it } from "vitest";

import {
  THEME_DOCK_INTERACTIVE_AT,
  themeDemoTheme,
} from "@/features/landing/helpers/themeDemo";

describe("themeDemoTheme", () => {
  it("returns the initial theme before the aquarelle threshold", () => {
    expect(themeDemoTheme(0, false, "sakura")).toBe("basic");
    expect(themeDemoTheme(0.14, false, "sakura")).toBe("basic");
  });

  it("switches to aquarelle at 0.15 and to sakura at 0.35", () => {
    expect(themeDemoTheme(0.15, false, "basic")).toBe("aquarelle");
    expect(themeDemoTheme(0.2, false, "basic")).toBe("aquarelle");
    expect(themeDemoTheme(0.34, false, "basic")).toBe("aquarelle");
    expect(themeDemoTheme(0.35, false, "basic")).toBe("sakura");
    expect(themeDemoTheme(0.5, false, "basic")).toBe("sakura");
    expect(themeDemoTheme(1, false, "basic")).toBe("sakura");
  });

  it("holds sakura after 0.35", () => {
    expect(themeDemoTheme(0.35, false, "basic")).toBe("sakura");
    expect(themeDemoTheme(0.7, false, "basic")).toBe("sakura");
    expect(themeDemoTheme(1, false, "basic")).toBe("sakura");
  });

  it("rewinds when scrolling back while untouched", () => {
    expect(
      [0, 0.2, 0.4, 0.6].map((progress) =>
        themeDemoTheme(progress, false, "basic"),
      ),
    ).toEqual(["basic", "aquarelle", "sakura", "sakura"]);

    expect(
      [0.6, 0.4, 0.2, 0].map((progress) =>
        themeDemoTheme(progress, false, "sakura"),
      ),
    ).toEqual(["sakura", "sakura", "aquarelle", "basic"]);
  });

  it("keeps the manual theme at any progress once touched", () => {
    for (const progress of [0, 0.15, 0.2, 0.35, 0.5, 1]) {
      expect(themeDemoTheme(progress, true, "cloud")).toBe("cloud");
    }
  });

  it("exposes the interactive dock threshold at 0.35", () => {
    expect(THEME_DOCK_INTERACTIVE_AT).toBe(0.35);
  });
});
