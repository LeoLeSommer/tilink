import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import CracksScene from "@/themes/kit/cracks/CracksScene";
import ui from "@/themes/cracks/ui";
import { resolveThemeColors } from "@/themes/themeTokens";

const light = resolveThemeColors("cracks", "terracotta", "light");

describe("cracks components", () => {
  it("keeps the static calques and hydrated canvas in the scene markup", () => {
    const markup = renderToStaticMarkup(
      <CracksScene
        colors={light}
        compact={false}
        contained={false}
        mode="light"
        themeId="cracks"
      />,
    );

    expect(markup).toContain("cracks-scene");
    expect(markup).toContain("ambience-cracks");
    expect(markup).toContain("ambience-cracks-accent");
    expect(markup).toContain("ambience-grain");
    expect(markup).toContain("cracks-canvas");
    expect(markup).toContain('data-ready="false"');
    expect(markup).not.toContain("cracks-fallback");
  });

  it("keeps the picker preview static without a canvas", () => {
    const Preview = ui.Preview;

    expect(Preview).toBeDefined();

    if (!Preview) {
      return;
    }

    const markup = renderToStaticMarkup(
      <Preview
        colors={light}
        mode="light"
        themeId="cracks"
        tintId="terracotta"
      />,
    );

    expect(markup).not.toContain("<canvas");
    expect(markup).toContain("theme-preview-cracks");
    expect(markup).toContain("theme-profile-cracks");
  });

  it("wires Scene, Preview and ProfileDecoration in the theme UI", () => {
    expect(typeof ui.Scene).toBe("function");
    expect(typeof ui.Preview).toBe("function");
    expect(typeof ui.ProfileDecoration).toBe("function");
  });
});
