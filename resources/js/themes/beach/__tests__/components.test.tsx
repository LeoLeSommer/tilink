import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import BeachPreview from "@/themes/beach/Preview";
import BeachScene from "@/themes/beach/Scene";
import { BEACH_PREVIEW_CARD } from "@/themes/beach/palette";
import ui from "@/themes/beach/ui";
import { resolveThemeColors } from "@/themes/themeTokens";

const light = resolveThemeColors("beach", undefined, "light");
const dark = resolveThemeColors("beach", undefined, "dark");

describe("beach components", () => {
  it("keeps the animated scene SSR-safe behind the hydrated canvas", () => {
    const markup = renderToStaticMarkup(
      <BeachScene
        colors={light}
        compact={false}
        contained={false}
        mode="light"
        reducedMotion={false}
        themeId="beach"
      />,
    );

    expect(markup).toContain("beach-canvas");
    expect(markup).not.toContain("beach-fallback");
  });

  it("renders the static light preview without a canvas", () => {
    const markup = renderToStaticMarkup(
      <BeachPreview colors={light} mode="light" themeId="beach" />,
    );

    expect(markup).not.toContain("<canvas");
    expect(markup).toContain("linear-gradient");
    expect(markup).toContain("#5BCBC3");
    expect(markup).not.toContain("#2F8C92");
    expect(markup).toContain(BEACH_PREVIEW_CARD.light.surface);
    expect(markup).not.toContain(BEACH_PREVIEW_CARD.dark.surface);
    expect(markup).not.toContain("<svg");
  });

  it("renders a distinct dark preview", () => {
    const lightMarkup = renderToStaticMarkup(
      <BeachPreview colors={light} mode="light" themeId="beach" />,
    );
    const darkMarkup = renderToStaticMarkup(
      <BeachPreview colors={dark} mode="dark" themeId="beach" />,
    );

    expect(darkMarkup).not.toContain("<canvas");
    expect(darkMarkup).toContain("#2F8C92");
    expect(darkMarkup).not.toContain("#5BCBC3 0%");
    expect(darkMarkup).toContain(BEACH_PREVIEW_CARD.dark.surface);
    expect(darkMarkup).not.toContain(BEACH_PREVIEW_CARD.light.surface);
    expect(darkMarkup).not.toBe(lightMarkup);
  });

  it("wires Scene and Preview in the theme UI without a card decoration", () => {
    expect(typeof ui.Scene).toBe("function");
    expect(typeof ui.Preview).toBe("function");
    expect("CardDecoration" in ui).toBe(false);
  });
});
