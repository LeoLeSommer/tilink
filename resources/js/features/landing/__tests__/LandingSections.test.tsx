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

import LandingContent, {
  type ShowcasePage,
} from "@/features/landing/components/LandingContent";
import I18nProvider from "@/shared/components/I18nProvider";

function decode(markup: string): string {
  return markup.replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
}

function renderLanding({
  dashboardHref = null,
  locale = "en" as const,
  showcase = [],
}: {
  dashboardHref?: string | null;
  locale?: "en" | "fr";
  showcase?: ShowcasePage[];
} = {}): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <LandingContent
        dashboardHref={dashboardHref}
        hasPage={dashboardHref !== null}
        showcase={showcase}
      />
    </I18nProvider>,
  );
}

function section(markup: string, marker: string): string {
  const match = markup.match(
    new RegExp(`<section[^>]*${marker}[^>]*>[\\s\\S]*?</section>`),
  );

  expect(match, marker).not.toBeNull();

  return match![0];
}

function footer(markup: string): string {
  const match = markup.match(
    /<footer[^>]*data-landing-footer="true"[^>]*>[\s\S]*?<\/footer>/,
  );

  expect(match).not.toBeNull();

  return match![0];
}

const WIDGET_TYPES = [
  "text",
  "link",
  "image",
  "video",
  "youtube",
  "spotify",
  "bandcamp",
  "apple_music",
  "deezer",
  "gallery",
] as const;

describe("landing widgets showcase", () => {
  it("renders all ten widget labels and the pinned headings in both locales", () => {
    const english = decode(renderLanding({ locale: "en" }));
    const widgets = section(english, 'id="widgets"');

    expect(widgets).toContain("A widget for everything you love.");
    expect(widgets).toContain(
      "Text, links, photos, videos, YouTube, Spotify, Bandcamp, Apple Music, Deezer, gallery: add what you want, put it where you want.",
    );

    const englishLabels: Record<(typeof WIDGET_TYPES)[number], string> = {
      text: "Text",
      link: "Link",
      image: "Image",
      video: "Video",
      youtube: "YouTube",
      spotify: "Spotify",
      bandcamp: "Bandcamp",
      apple_music: "Apple Music",
      deezer: "Deezer",
      gallery: "Gallery",
    };

    for (const type of WIDGET_TYPES) {
      const panel = widgets.match(
        new RegExp(
          `<article[^>]*data-landing-widget="${type}"[^>]*>[\\s\\S]*?</article>`,
        ),
      );

      expect(panel, type).not.toBeNull();
      expect(panel![0]).toContain(
        `<h3 class="landing-wdemo-label">${englishLabels[type]}</h3>`,
      );
    }

    const french = decode(renderLanding({ locale: "fr" }));
    const frenchWidgets = section(french, 'id="widgets"');

    expect(frenchWidgets).toContain("Un widget pour chaque envie.");
    expect(frenchWidgets).toContain(
      "Texte, liens, photos, vidéos, YouTube, Spotify, Bandcamp, Apple Music, Deezer, galerie : ajoute ce que tu veux, place-le où tu veux.",
    );

    const frenchLabels: Record<(typeof WIDGET_TYPES)[number], string> = {
      text: "Texte",
      link: "Lien",
      image: "Image",
      video: "Vidéo",
      youtube: "YouTube",
      spotify: "Spotify",
      bandcamp: "Bandcamp",
      apple_music: "Apple Music",
      deezer: "Deezer",
      gallery: "Galerie",
    };

    for (const type of WIDGET_TYPES) {
      const panel = frenchWidgets.match(
        new RegExp(
          `<article[^>]*data-landing-widget="${type}"[^>]*>[\\s\\S]*?</article>`,
        ),
      );

      expect(panel, type).not.toBeNull();
      expect(panel![0]).toContain(
        `<h3 class="landing-wdemo-label">${frenchLabels[type]}</h3>`,
      );
    }
  });
});

describe("landing showcase pages", () => {
  it("renders one link per page with slug fallback and hides when empty", () => {
    const showcase: ShowcasePage[] = [
      { slug: "alice", name: "Alice", description: "Designer & maker" },
      { slug: "bob", name: "", description: "" },
    ];
    const markup = decode(renderLanding({ locale: "en", showcase }));
    const cards = section(markup, 'data-landing-showcase="true"');

    expect(cards).toContain("Pages made with Tilink");
    expect(cards.match(/class="landing-showcase-card"/g) ?? []).toHaveLength(2);
    expect(cards).toContain('href="/alice"');
    expect(cards).toContain('href="/bob"');
    expect(cards).toContain('<span class="landing-showcase-name">Alice</span>');
    expect(cards).toContain("Designer & maker");
    expect(cards).toContain('<span class="landing-showcase-name">bob</span>');
    expect(cards).toContain(
      '<span class="landing-showcase-handle">/bob</span>',
    );

    const empty = renderLanding({ locale: "en", showcase: [] });

    expect(empty).not.toContain("landing-showcase");
    expect(empty).not.toContain("Pages made with Tilink");

    const frenchEmpty = renderLanding({ locale: "fr", showcase: [] });

    expect(frenchEmpty).not.toContain("landing-showcase");
    expect(frenchEmpty).not.toContain("Des pages faites avec Tilink");
  });
});

describe("landing steps and Premium callout", () => {
  it("keeps the three existing step titles in order", () => {
    const english = decode(renderLanding({ locale: "en" }));
    const steps = section(english, 'data-landing-steps="true"');

    for (const title of ["Pick your address", "Build your grid", "Share it"]) {
      expect(steps).toContain(title);
    }

    expect(steps.indexOf("Pick your address")).toBeLessThan(
      steps.indexOf("Build your grid"),
    );
    expect(steps.indexOf("Build your grid")).toBeLessThan(
      steps.indexOf("Share it"),
    );
    expect(steps.match(/data-landing-step="/g) ?? []).toHaveLength(3);

    const french = decode(renderLanding({ locale: "fr" }));
    const frenchSteps = section(french, 'data-landing-steps="true"');

    for (const title of [
      "Choisissez votre adresse",
      "Composez votre grille",
      "Partagez-la",
    ]) {
      expect(frenchSteps).toContain(title);
    }
  });

  it("renders the pinned Premium callout linking to /premium", () => {
    const english = decode(renderLanding({ locale: "en" }));
    const premium = section(english, 'data-landing-premium="true"');

    expect(premium).toContain('href="/premium"');
    expect(premium).toContain("Want to go further?");
    expect(premium).toContain(
      "Premium themes, page stats and even more personalisation.",
    );
    expect(premium).toContain("Discover Premium");

    const french = decode(renderLanding({ locale: "fr" }));
    const frenchPremium = section(french, 'data-landing-premium="true"');

    expect(frenchPremium).toContain('href="/premium"');
    expect(frenchPremium).toContain("Envie d'aller plus loin ?");
    expect(frenchPremium).toContain(
      "Thèmes premium, statistiques de la page et encore plus de personnalisation.",
    );
    expect(frenchPremium).toContain("Découvrir Premium");
  });
});

describe("landing footer", () => {
  it("shows two /login CTAs for guests in both locales", () => {
    const english = footer(renderLanding({ locale: "en" }));

    expect(english.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(english).toContain("Create my page");
    expect(english).toContain("Sign in");
    expect(english).toContain("Tilink");
    expect(english).toContain("Your personal space, on one page.");

    const french = footer(renderLanding({ locale: "fr" }));

    expect(french.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(french).toContain("Créer ma page");
    expect(french).toContain("Se connecter");
    expect(french).toContain("Votre espace personnel, en une page.");
  });

  it("shows a single dashboard CTA for signed-in visitors", () => {
    const english = footer(
      renderLanding({ dashboardHref: "/alice", locale: "en" }),
    );

    expect(english).toContain('href="/alice"');
    expect(english).toContain("My page");
    expect(english).not.toContain('href="/login"');
    expect(english).not.toContain("Sign in");

    const french = footer(
      renderLanding({ dashboardHref: "/onboarding/slug", locale: "fr" }),
    );

    expect(french).toContain('href="/onboarding/slug"');
    expect(french).toContain("Ma page");
    expect(french).not.toContain('href="/login"');
    expect(french).not.toContain("Se connecter");
  });
});

describe("landing section order", () => {
  it("renders widgets, showcase, steps, Premium then the footer", () => {
    const markup = renderLanding({
      showcase: [{ slug: "alice", name: "Alice", description: "" }],
    });
    const markers = [
      'id="widgets"',
      'data-landing-showcase="true"',
      'data-landing-steps="true"',
      'data-landing-premium="true"',
      'data-landing-footer="true"',
    ];
    const positions = markers.map((marker) => markup.indexOf(marker));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});
