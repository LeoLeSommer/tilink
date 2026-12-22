import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import AquarellePreview from "@/themes/aquarelle/Preview";
import AquarelleScene from "@/themes/aquarelle/Scene";
import {
  GLASS,
  PREVIEW_BACKDROP,
  previewTintFilter,
} from "@/themes/aquarelle/palette";
import { resolveThemeColors } from "@/themes/themeTokens";

const light = resolveThemeColors("aquarelle", "plum", "light");
const dark = resolveThemeColors("aquarelle", "plum", "dark");
const ocean = resolveThemeColors("aquarelle", "ocean", "light");

describe("aquarelle components", () => {
  it("renders the pre-rendered watercolour preview with a glass card", () => {
    const markup = renderToStaticMarkup(
      <AquarellePreview
        colors={light}
        mode="light"
        themeId="aquarelle"
        tintId="plum"
      />,
    );

    expect(markup).not.toContain("<canvas");
    expect(markup).not.toContain("radial-gradient");
    expect(markup).toContain(PREVIEW_BACKDROP.light);
    expect(markup).not.toContain(PREVIEW_BACKDROP.dark);
    expect(markup).not.toContain("hue-rotate");
    expect(markup).toContain(light.background);
    expect(markup).toContain(GLASS.light.surface);
    expect(markup).toContain(GLASS.light.edge);
  });

  it("uses the dark artwork and glass card in dark mode", () => {
    const markup = renderToStaticMarkup(
      <AquarellePreview
        colors={dark}
        mode="dark"
        themeId="aquarelle"
        tintId="plum"
      />,
    );

    expect(markup).toContain(PREVIEW_BACKDROP.dark);
    expect(markup).not.toContain(PREVIEW_BACKDROP.light);
    expect(markup).toContain(GLASS.dark.surface);
    expect(markup).toContain(GLASS.dark.edge);
    expect(markup).not.toContain(GLASS.light.surface);
  });

  it("rotates the preview artwork with the selected tint", () => {
    const markup = renderToStaticMarkup(
      <AquarellePreview
        colors={ocean}
        mode="light"
        themeId="aquarelle"
        tintId="ocean"
      />,
    );

    const filter = previewTintFilter(ocean, "light");

    expect(filter).toBeDefined();
    expect(markup).toContain(filter ?? "");
    expect(markup).toContain("hue-rotate(");
  });

  it("keeps the watercolour scene SSR-safe behind the hydrated canvas", () => {
    const markup = renderToStaticMarkup(
      <AquarelleScene
        colors={light}
        compact={false}
        contained={false}
        mode="light"
        reducedMotion={false}
        themeId="aquarelle"
      />,
    );

    expect(markup).toContain("aquarelle-canvas");
    expect(markup).not.toContain("aquarelle-fallback");
  });
});
