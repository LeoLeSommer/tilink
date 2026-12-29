import { renderToStaticMarkup } from "react-dom/server";

import NocturnePreview from "@/themes/nocturne/Preview";
import NocturneProfileDecoration from "@/themes/nocturne/ProfileDecoration";
import NocturneScene from "@/themes/nocturne/scene/NocturneScene";
import ui from "@/themes/nocturne/ui";
import { resolveThemeColors } from "@/themes/themeTokens";

const lightColors = resolveThemeColors("nocturne", undefined, "light");
const darkColors = resolveThemeColors("nocturne", undefined, "dark");

function sceneProps(mode: "light" | "dark", compact = false) {
  return {
    colors: mode === "dark" ? darkColors : lightColors,
    mode,
    compact,
    contained: false,
    themeId: "nocturne" as const,
  };
}

describe("nocturne theme ui and SSR components", () => {
  it("exposes Scene, Preview and ProfileDecoration without widget CardDecoration or Foreground", () => {
    expect(typeof ui.Scene).toBe("function");
    expect(typeof ui.Preview).toBe("function");
    expect(typeof ui.ProfileDecoration).toBe("function");
    expect("CardDecoration" in ui).toBe(false);
    expect("Foreground" in ui).toBe(false);
  });

  it("renders nothing for Scene on SSR before hydration", () => {
    expect(
      renderToStaticMarkup(<NocturneScene {...sceneProps("light")} />),
    ).toBe("");
    expect(
      renderToStaticMarkup(<NocturneScene {...sceneProps("dark", true)} />),
    ).toBe("");
  });

  it("renders profile corner sprays and bottom-left wing aria-hidden on SSR", () => {
    const markup = renderToStaticMarkup(<NocturneProfileDecoration />);

    expect(markup).toContain("theme-nocturne-profile-deco");
    expect(markup).toContain("theme-nocturne-profile-spray-left");
    expect(markup).toContain("theme-nocturne-profile-spray-right");
    expect(markup).toContain("theme-nocturne-profile-wing");
    expect(markup).toContain("theme-nocturne-card-float");
    expect(markup).toContain('aria-hidden="true"');
    expect(markup.match(/<svg\b/g)).toHaveLength(3);
    expect(markup).not.toContain("<canvas");
  });

  it.each(["light", "dark"] as const)(
    "renders the static %s picker preview without canvas or theme CSS variables",
    (mode) => {
      const colors = mode === "light" ? lightColors : darkColors;
      const markup = renderToStaticMarkup(
        <NocturnePreview colors={colors} mode={mode} themeId="nocturne" />,
      );

      expect(markup).not.toContain("<canvas");
      expect(markup).not.toContain("var(--");
      expect(markup).toContain(`data-nocturne-preview="${mode}"`);
      expect(markup).toContain(colors.primary);
      expect(markup).toContain("inset 0 0 0 4px");
    },
  );

  it("renders an identical preview while another theme and mode are active", () => {
    const standalone = renderToStaticMarkup(
      <NocturnePreview colors={darkColors} mode="dark" themeId="nocturne" />,
    );
    const insideBasicLight = renderToStaticMarkup(
      <div data-theme="basic" data-mode="light" data-tint="sage">
        <NocturnePreview colors={darkColors} mode="dark" themeId="nocturne" />
      </div>,
    );
    const insidePoolDark = renderToStaticMarkup(
      <div data-theme="pool" data-mode="dark" className="chrome-neutral">
        <NocturnePreview colors={darkColors} mode="dark" themeId="nocturne" />
      </div>,
    );

    expect(insideBasicLight).toContain(standalone);
    expect(insidePoolDark).toContain(standalone);
  });
});
