import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children?: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}));

import LandingContent from "@/features/landing/components/LandingContent";
import ThemeDock from "@/features/landing/components/ThemeDock";
import {
  DEMO_THEME_IDS,
  INITIAL_DEMO_STATE,
  resolveDemoState,
  type DemoThemeId,
} from "@/features/landing/helpers/demoThemes";
import I18nProvider from "@/shared/components/I18nProvider";

function renderLanding({
  dashboardHref = null,
  hasPage = false,
  locale = "en" as const,
}: {
  dashboardHref?: string | null;
  hasPage?: boolean;
  locale?: "en" | "fr";
} = {}): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <LandingContent
        dashboardHref={dashboardHref}
        hasPage={hasPage}
        showcase={[]}
      />
    </I18nProvider>,
  );
}

function renderDock(themeId: DemoThemeId, locale: "en" | "fr" = "en"): string {
  const resolved = resolveDemoState({ ...INITIAL_DEMO_STATE, themeId });

  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <ThemeDock
        activeTintId={resolved.resolvedTint.tintId}
        backgroundOnly={false}
        fixedMode={resolved.fixedMode}
        hue={resolved.resolvedTint.hue}
        onSelectHue={vi.fn()}
        onSelectMode={vi.fn()}
        onSelectTheme={vi.fn()}
        onSelectTint={vi.fn()}
        onToggleBackground={vi.fn()}
        resolvedMode={resolved.resolvedMode}
        themeId={themeId}
        tintable={resolved.tintable}
      />
    </I18nProvider>,
  );
}

function buttonTag(markup: string, attribute: string): string {
  const match = markup.match(new RegExp(`<button[^>]*${attribute}[^>]*>`));

  expect(match, attribute).not.toBeNull();

  return match![0];
}

function tintButtons(markup: string): string[] {
  return Array.from(
    markup.matchAll(/<button[^>]*data-landing-tint="[^"]+"[^>]*>/g),
    (match) => match[0],
  );
}

function heroSection(markup: string): string {
  const match = markup.match(
    /<section[^>]*class="landing-hero"[^>]*>[\s\S]*?<\/section>/,
  );

  expect(match).not.toBeNull();

  return match![0];
}

describe("landing hero CTAs", () => {
  it("invites guests to create a page or sign in on /login", () => {
    const markup = renderLanding({ locale: "en" });
    const hero = heroSection(markup);

    expect(hero.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(hero).toContain("Create my page");
    expect(hero).toContain("Sign in");
    expect(markup).not.toContain("My page");
    expect(hero).toContain('href="/premium"');

    const french = renderLanding({ locale: "fr" });
    const frenchHero = heroSection(french);

    expect(frenchHero.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(frenchHero).toContain("Créer ma page");
    expect(frenchHero).toContain("Se connecter");
    expect(frenchHero).toContain('href="/premium"');
  });

  it("shows a single primary link to the dashboard for signed-in owners", () => {
    const markup = renderLanding({
      dashboardHref: "/alice",
      hasPage: true,
      locale: "en",
    });

    expect(markup).toContain('href="/alice"');
    expect(markup).toContain("My page");
    expect(markup).not.toContain("Create my page");
    expect(markup).not.toContain("Sign in");
    expect(markup).not.toContain('href="/login"');

    const onboarding = renderLanding({
      dashboardHref: "/onboarding/slug",
      hasPage: false,
      locale: "fr",
    });

    expect(onboarding).toContain('href="/onboarding/slug"');
    expect(onboarding).toContain("Ma page");
    expect(onboarding).not.toContain("Se connecter");
    expect(onboarding).not.toContain('href="/login"');
  });
});

function decode(markup: string): string {
  return markup.replaceAll("&#x27;", "'");
}

describe("landing hero copy and widget shelf", () => {
  it("renders the pinned hero copy and the widget shelf in both locales", () => {
    const english = decode(renderLanding({ locale: "en" }));

    expect(english).not.toContain("landing-eyebrow");
    expect(english).not.toContain("your corner of the web, handmade");
    expect(english).toContain("Your corner");
    expect(english).toContain("of the internet,");
    expect(english).toContain("made by hand");
    expect(english).toContain(
      "Links, photos, music, videos: put your widgets together like a collage, pick a theme that feels like you, and share one link.",
    );
    expect(english).toContain("Free to start · nothing to install");
    expect(english).toContain("This is a real page · change the theme");
    expect(english).toContain("themes for every mood");
    expect(english).toContain("Your widgets");
    expect(english.match(/class="landing-wtile"/g) ?? []).toHaveLength(9);
    for (const tile of [
      "Text",
      "Links",
      "Images",
      "Videos",
      "YouTube",
      "Spotify",
      "Bandcamp",
      "Apple Music",
      "Deezer",
    ]) {
      expect(english).toContain(`>${tile}<`);
    }

    const french = decode(renderLanding({ locale: "fr" }));

    expect(french).not.toContain("landing-eyebrow");
    expect(french).not.toContain("sans costard");
    expect(french).toContain("Ton coin");
    expect(french).toContain("d'internet,");
    expect(french).toContain("fait main");
    expect(french).toContain(
      "Liens, photos, musique, vidéos : assemble tes widgets comme un collage, choisis un thème qui te ressemble, et partage juste un lien.",
    );
    expect(french).toContain("Gratuit pour commencer · aucune installation");
    expect(french).toContain("C'est une vraie page · change le thème");
    expect(french).toContain("des thèmes pour tous les goûts");
    expect(french).toContain("Tes widgets");
    for (const tile of [
      "Texte",
      "Liens",
      "Images",
      "Vidéos",
      "YouTube",
      "Spotify",
      "Bandcamp",
      "Apple Music",
      "Deezer",
    ]) {
      expect(french).toContain(`>${tile}<`);
    }
  });
});

describe("landing theme demo", () => {
  it("renders the curated theme pack, the more-themes label and the default preview scope", () => {
    const markup = renderLanding({ locale: "en" });
    const positions = DEMO_THEME_IDS.map((themeId) =>
      markup.indexOf(`data-landing-theme="${themeId}"`),
    );

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(markup).toContain(">Basic<");
    expect(markup).toContain(">Stripes<");
    expect(markup).toContain(">Aquarelle<");
    expect(markup).toContain(">Cloud<");
    expect(markup).toContain(">Hippie<");
    expect(markup).toContain(">Sakura<");
    expect(markup).toContain("+ more themes");

    const french = decode(renderLanding({ locale: "fr" }));

    expect(french).toContain(">Nuage<");
    expect(french).toContain("+ d'autres thèmes");

    expect(markup.match(/page-theme/g) ?? []).toHaveLength(1);
    expect(markup.match(/data-theme=/g) ?? []).toHaveLength(1);
    expect(markup.match(/data-mode=/g) ?? []).toHaveLength(1);
    expect(markup.match(/data-tint=/g) ?? []).toHaveLength(1);
    expect(markup).toMatch(
      /class="page-theme landing-preview"[^>]*data-landing-preview="true"[^>]*data-mode="light"[^>]*data-theme="basic"[^>]*data-tint="sage"/,
    );

    const outsidePreview = markup.replace(
      /<div[^>]*data-landing-preview="true"[^>]*>/,
      "",
    );

    expect(outsidePreview).not.toContain("page-theme");
    expect(outsidePreview).not.toContain("data-theme=");
    expect(outsidePreview).not.toContain("data-tint=");
    expect(outsidePreview).not.toContain("data-mode=");
  });

  it("renders a filled framed preview in the default state", () => {
    const markup = renderLanding({ locale: "en" });

    expect(markup).toContain('role="img"');
    expect(markup).toContain("Live preview of a Tilink page");
    expect(markup).toContain("landing-preview-grid");
    expect(markup).toContain("Léa Le Sommer");
    expect(markup).toContain("A corner of the web all mine.");
    expect(markup).toContain("Sunset");
    expect(markup).toContain("Summer 2026");
    expect(buttonTag(markup, 'data-landing-theme="basic"')).toContain(
      'aria-pressed="true"',
    );
    expect(buttonTag(markup, 'data-landing-mode="light"')).toContain(
      'aria-pressed="true"',
    );
    expect(buttonTag(markup, 'data-landing-tint="sage"')).toContain(
      'aria-pressed="true"',
    );
  });

  it("disables fixed-palette and fixed-mode controls only for hippie, cloud and sakura", () => {
    for (const themeId of ["hippie", "cloud", "sakura"] as const) {
      const markup = renderDock(themeId);

      expect(markup).toContain("Fixed palette for this theme");
      expect(markup).not.toContain("or drag the wheel");
      expect(buttonTag(markup, 'data-landing-mode="light"')).toContain(
        "disabled",
      );
      expect(buttonTag(markup, 'data-landing-mode="dark"')).toContain(
        "disabled",
      );
      expect(tintButtons(markup)).toHaveLength(6);
      for (const button of tintButtons(markup)) {
        expect(button).toContain("disabled");
      }
      const hue = markup.match(/<input[^>]*data-landing-hue="true"[^>]*>/);

      expect(hue).not.toBeNull();
      expect(hue![0]).toContain("disabled");
      expect(markup).toContain("+ more themes");
    }

    for (const themeId of ["basic", "stripes", "aquarelle"] as const) {
      const markup = renderDock(themeId);

      expect(markup).toContain("or drag the wheel");
      expect(markup).not.toContain("Fixed palette for this theme");
      expect(buttonTag(markup, 'data-landing-mode="light"')).not.toContain(
        "disabled",
      );
      expect(buttonTag(markup, 'data-landing-mode="dark"')).not.toContain(
        "disabled",
      );
      expect(tintButtons(markup)).toHaveLength(6);
      for (const button of tintButtons(markup)) {
        expect(button).not.toContain("disabled");
      }
      const hue = markup.match(/<input[^>]*data-landing-hue="true"[^>]*>/);

      expect(hue).not.toBeNull();
      expect(hue![0]).not.toContain("disabled");
      expect(markup).toContain("+ more themes");
    }
  });
});
