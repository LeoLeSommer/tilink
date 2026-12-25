import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import SakuraCardDecoration from "@/themes/sakura/CardDecoration";
import SakuraForeground from "@/themes/sakura/Foreground";
import {
  SAKURA_BRANCH_CARD,
  SAKURA_BRANCH_PROFILE,
  SAKURA_PAPER,
  SAKURA_POSTER,
  SAKURA_PREVIEW,
  SAKURA_VIDEO,
} from "@/themes/sakura/palette";
import SakuraPreview from "@/themes/sakura/Preview";
import SakuraProfileDecoration from "@/themes/sakura/ProfileDecoration";
import SakuraScene from "@/themes/sakura/Scene";
import { resolveThemeColors } from "@/themes/themeTokens";

const colors = resolveThemeColors("sakura");

function countClass(markup: string, className: string): number {
  return markup.split(`class="${className}"`).length - 1;
}

describe("sakura components", () => {
  it("renders the sky video scene with 1080p sources and 38 petals by default", () => {
    const markup = renderToStaticMarkup(
      <SakuraScene
        colors={colors}
        compact={false}
        contained={false}
        mode="light"
        themeId="sakura"
      />,
    );

    expect(markup).toContain("theme-sakura-scene");
    expect(markup).not.toContain("theme-sakura-scene-compact");
    expect(markup).toContain(`class="theme-sakura-poster"`);
    expect(markup).toContain(`src="${SAKURA_POSTER}"`);
    expect(markup).toContain("<video");
    expect(markup).toMatch(/<video[^>]*muted/);
    expect(markup).toMatch(/<video[^>]*loop/);
    expect(markup).toMatch(/<video[^>]*playsinline/i);
    expect(markup).toContain(`poster="${SAKURA_POSTER}"`);
    expect(markup).toContain(`src="${SAKURA_VIDEO.high.mp4}"`);
    expect(markup).toContain(`src="${SAKURA_VIDEO.high.webm}"`);
    expect(markup.indexOf(SAKURA_VIDEO.high.mp4)).toBeLessThan(
      markup.indexOf(SAKURA_VIDEO.high.webm),
    );
    expect(markup).not.toContain(SAKURA_VIDEO.low.mp4);
    expect(markup).not.toContain(SAKURA_VIDEO.low.webm);
    expect(markup).toContain("theme-sakura-veil");
    expect(markup).not.toContain("theme-sakura-petals");

    const foreground = renderToStaticMarkup(
      <SakuraForeground
        colors={colors}
        compact={false}
        contained={false}
        mode="light"
        themeId="sakura"
      />,
    );

    expect(foreground).toContain("theme-sakura-petals");
    expect(countClass(foreground, "theme-sakura-petal")).toBe(38);
  });

  it("renders 720p sources, compact framing and 18 petals when compact", () => {
    const markup = renderToStaticMarkup(
      <SakuraScene
        colors={colors}
        compact
        contained={false}
        mode="light"
        themeId="sakura"
      />,
    );

    expect(markup).toContain("theme-sakura-scene-compact");
    expect(markup).toContain(`src="${SAKURA_VIDEO.low.mp4}"`);
    expect(markup).toContain(`src="${SAKURA_VIDEO.low.webm}"`);
    expect(markup).not.toContain(SAKURA_VIDEO.high.mp4);
    expect(markup).not.toContain(SAKURA_VIDEO.high.webm);

    const foreground = renderToStaticMarkup(
      <SakuraForeground
        colors={colors}
        compact
        contained={false}
        mode="light"
        themeId="sakura"
      />,
    );

    expect(countClass(foreground, "theme-sakura-petal")).toBe(18);
  });

  it("renders Branch 1 on the profile decoration", () => {
    const markup = renderToStaticMarkup(<SakuraProfileDecoration />);

    expect(markup).toContain("theme-sakura-profile-deco");
    expect(markup).toContain(`src="${SAKURA_BRANCH_PROFILE}"`);
  });

  it("switches the widget-card watermark variant on accentIndex % 3", () => {
    const variants = [0, 1, 2, 3].map((accentIndex) =>
      renderToStaticMarkup(
        <SakuraCardDecoration
          accentIndex={accentIndex}
          colors={colors}
          mode="light"
          themeId="sakura"
        />,
      ),
    );

    expect(variants[0]).toContain("theme-sakura-card-deco-0");
    expect(variants[1]).toContain("theme-sakura-card-deco-1");
    expect(variants[2]).toContain("theme-sakura-card-deco-2");
    expect(variants[3]).toContain("theme-sakura-card-deco-0");
    expect(variants[0]).toContain(`src="${SAKURA_BRANCH_CARD}"`);
  });

  it("renders the static poster preview with six petals and the mock card", () => {
    const markup = renderToStaticMarkup(
      <SakuraPreview colors={colors} mode="light" themeId="sakura" />,
    );

    expect(markup).toContain(SAKURA_POSTER);
    expect(markup).toContain(SAKURA_PAPER);
    expect(markup).toContain(SAKURA_PREVIEW.backgroundPosition);
    expect(markup).toContain(SAKURA_PREVIEW.cardBackground);
    expect(markup).not.toContain("<video");
    expect(markup).not.toContain("<canvas");
    expect(countClass(markup, "theme-sakura-preview-petal")).toBe(6);
  });
});
