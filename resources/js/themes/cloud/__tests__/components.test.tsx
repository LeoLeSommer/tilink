import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CLOUD_POSTER, CLOUD_VIDEO } from "@/themes/cloud/palette";
import CloudPreview from "@/themes/cloud/Preview";
import CloudProfileDecoration from "@/themes/cloud/ProfileDecoration";
import CloudScene from "@/themes/cloud/Scene";
import { resolveThemeColors } from "@/themes/themeTokens";

const colors = resolveThemeColors("cloud");

function countClass(markup: string, className: string): number {
  return markup.split(`class="${className}"`).length - 1;
}

describe("cloud components", () => {
  it("renders the looping video scene with 1080p sources by default", () => {
    const markup = renderToStaticMarkup(
      <CloudScene
        colors={colors}
        compact={false}
        contained={false}
        mode="light"
        reducedMotion={false}
        themeId="cloud"
      />,
    );

    expect(markup).toContain("<video");
    expect(markup).toMatch(/<video[^>]*muted/);
    expect(markup).toMatch(/<video[^>]*loop/);
    expect(markup).toMatch(/<video[^>]*playsinline/i);
    expect(markup).toContain(`poster="${CLOUD_POSTER}"`);
    expect(markup).toContain(`src="${CLOUD_VIDEO.high.mp4}"`);
    expect(markup).toContain(`src="${CLOUD_VIDEO.high.webm}"`);
    expect(markup.indexOf(CLOUD_VIDEO.high.mp4)).toBeLessThan(
      markup.indexOf(CLOUD_VIDEO.high.webm),
    );
    expect(markup).not.toContain(CLOUD_VIDEO.low.mp4);
    expect(markup).not.toContain(CLOUD_VIDEO.low.webm);
    expect(markup).not.toContain("theme-cloud-scene-compact");
    expect(markup).toContain(CLOUD_POSTER);
    expect(markup).toContain("theme-cloud-veil");
    expect(markup).toContain("theme-cloud-glow");
    expect(markup).toContain("theme-cloud-rays");
    expect(markup).toContain("theme-cloud-mist-a");
    expect(markup).toContain("theme-cloud-mist-b");
  });

  it("renders 720p sources and the compact framing when compact", () => {
    const markup = renderToStaticMarkup(
      <CloudScene
        colors={colors}
        compact
        contained={false}
        mode="light"
        reducedMotion={false}
        themeId="cloud"
      />,
    );

    expect(markup).toContain("theme-cloud-scene-compact");
    expect(markup).toContain(`src="${CLOUD_VIDEO.low.mp4}"`);
    expect(markup).toContain(`src="${CLOUD_VIDEO.low.webm}"`);
    expect(markup).not.toContain(CLOUD_VIDEO.high.mp4);
    expect(markup).not.toContain(CLOUD_VIDEO.high.webm);
  });

  it("renders a static poster preview without video or canvas", () => {
    const markup = renderToStaticMarkup(
      <CloudPreview colors={colors} mode="light" themeId="cloud" />,
    );

    expect(markup).toContain(CLOUD_POSTER);
    expect(markup).not.toContain("<video");
    expect(markup).not.toContain("<canvas");
    expect(markup).toContain("50% 44%");
  });

  it("renders the profile suns and wisps", () => {
    const markup = renderToStaticMarkup(<CloudProfileDecoration />);

    expect(markup).toContain("theme-cloud-profile-deco");
    expect(markup).toContain("theme-cloud-sun-s1");
    expect(markup).toContain("theme-cloud-sun-s2");
    expect(countClass(markup, "theme-cloud-wisp")).toBe(2);
  });
});
