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

function decode(markup: string): string {
  return markup.replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
}

function heroSection(markup: string): string {
  const match = markup.match(
    /<section[^>]*class="landing-hero"[^>]*>[\s\S]*?<\/section>/,
  );

  expect(match).not.toBeNull();

  return match![0];
}

function footer(markup: string): string {
  const match = markup.match(
    /<footer[^>]*data-landing-footer="true"[^>]*>[\s\S]*?<\/footer>/,
  );

  expect(match).not.toBeNull();

  return match![0];
}

function finalCta(markup: string): string {
  const match = markup.match(
    /<section[^>]*data-landing-film-final="true"[^>]*>[\s\S]*?<\/section>/,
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

describe("landing hero copy and lightened hero", () => {
  it("renders the headline, lede, micro line and preview in both locales", () => {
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
    expect(english).toContain("Live preview of a Tilink page");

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
    expect(french).toContain("Aperçu vivant d'une page Tilink");
  });

  it("drops tapes, stickers and the widget shelf, and mounts the dock in the stage", () => {
    for (const locale of ["en", "fr"] as const) {
      const markup = renderLanding({ locale });
      const dockMarkup = markup.match(/<div[^>]*data-film-dock="true"[^>]*>/);

      expect(markup).not.toContain("landing-tape");
      expect(markup).not.toContain("landing-sticker");
      expect(markup).not.toContain("landing-shelf");
      expect(heroSection(markup)).not.toContain("landing-dock");
      expect(dockMarkup).not.toBeNull();
      expect(dockMarkup![0]).toContain('class="landing-film-dock"');
      expect(dockMarkup![0]).toContain("inert");
    }
  });

  it("renders the framed mock page preview by default", () => {
    const markup = renderLanding({ locale: "en" });

    expect(markup).toContain('role="img"');
    expect(markup).toContain('data-landing-preview="true"');
    expect(markup).toContain("landing-preview-grid");
    expect(markup).toContain("Léa Le Sommer");
    expect(markup).toContain("A corner of the web all mine.");
    expect(markup).toContain("Sunset");
    expect(markup).toContain("Summer 2026");
    expect(markup.match(/data-landing-preview="true"/g) ?? []).toHaveLength(1);
    expect(markup).not.toContain("data-film-canvas");
  });
});

describe("landing scroll film", () => {
  it("emits the film contract and all chapter copy in order in English", () => {
    const markup = decode(renderLanding({ locale: "en" }));
    const film = markup.indexOf('data-landing-film="true"');

    expect(film).toBeGreaterThan(-1);
    expect(markup).toContain('data-active-step="hero"');
    expect(markup).toContain("--film-grid-progress");
    expect(markup).toContain("--film-arrange-progress");
    expect(markup).toContain("--film-themes-progress");

    const markers = [
      'data-film-step="grid"',
      'data-film-step="arrange"',
      'data-film-step="themes"',
    ];
    const positions = markers.map((marker) => markup.indexOf(marker));

    expect(positions.every((position) => position > film)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));

    const chapters = [
      [
        "A widget grid for everything you make.",
        "Text, links, photos, music, videos: set down whatever you want, at your own pace. No template, no hidden menu — just building blocks that fit together.",
      ],
      [
        "Reorder your grid however you like.",
        "Grab a widget, move it, drop it: the grid rearranges around it. Your page, your layout.",
      ],
      [
        "Themes to express your vibe.",
        "Light or dark, a pattern, a tint: change the mood in one click. Your page feels like you — without writing a line of CSS.",
      ],
    ];

    for (const [title, body] of chapters) {
      expect(markup).toContain(title);
      expect(markup).toContain(body);
    }
  });

  it("renders the exact French chapter copy", () => {
    const markup = decode(renderLanding({ locale: "fr" }));

    for (const [title, body] of [
      [
        "Une grille de widgets pour partager tes créations.",
        "Texte, liens, photos, musique, vidéos : pose ce que tu veux, à ton rythme. Pas de template, pas de menu caché — juste des briques qui s'assemblent.",
      ],
      [
        "Réordonne ta grille comme tu le sens.",
        "Attrape un widget, déplace-le, lâche-le : la grille se réorganise autour de lui. Ta page, ta mise en page.",
      ],
      [
        "Des thèmes pour exprimer ta vibe.",
        "Clair ou sombre, un motif, une teinte : change d'ambiance en un clic. Ta page te ressemble sans écrire une ligne de CSS.",
      ],
    ]) {
      expect(markup).toContain(title);
      expect(markup).toContain(body);
    }
  });

  it("removes the superseded sections and keeps the footer after the story", () => {
    const markup = renderLanding({ locale: "en" });

    expect(markup).not.toContain("landing-playground");
    expect(markup).not.toContain("data-landing-playground");
    expect(markup).not.toContain("landing-showcase");
    expect(markup).not.toContain("landing-steps");
    expect(markup).not.toContain("data-landing-steps");
    expect(markup).not.toContain("landing-premium-card");
    expect(markup).not.toContain("data-landing-premium");
    expect(markup).not.toContain('id="widgets"');
    expect(markup).not.toContain("landing-shelf");

    expect(markup.indexOf('data-landing-film="true"')).toBeLessThan(
      markup.indexOf('data-landing-film-final="true"'),
    );
    expect(markup.indexOf('data-landing-film-final="true"')).toBeLessThan(
      markup.indexOf('data-landing-footer="true"'),
    );
  });

  it("keeps the compact CTA absent at the top of the page", () => {
    expect(renderLanding({ locale: "en" })).not.toContain(
      "data-landing-compact-cta",
    );
  });

  it("renders the theme dock in the stage, inert outside the themes chapter, in both locales", () => {
    const cases = [
      {
        locale: "en" as const,
        labels: [
          "Page theme",
          "Display mode",
          "Show background",
          "Tint",
          "+ more themes",
        ],
      },
      {
        locale: "fr" as const,
        labels: [
          "Thème de la page",
          "Mode d'affichage",
          "Voir le fond",
          "Teinte",
          "+ d'autres thèmes",
        ],
      },
    ];

    for (const { locale, labels } of cases) {
      const markup = decode(renderLanding({ locale }));
      const dock = markup.match(/<div[^>]*data-film-dock="true"[^>]*>/);

      expect(markup).toContain('data-active-step="hero"');
      expect(dock).not.toBeNull();
      expect(dock![0]).toContain("inert");
      expect(markup.match(/data-film-dock="true"/g) ?? []).toHaveLength(1);
      expect(markup.match(/class="landing-dock"/g) ?? []).toHaveLength(1);
      expect(markup).toContain('data-landing-theme="basic"');
      expect(markup).toContain('data-landing-theme="aquarelle"');
      expect(markup).toContain('data-landing-theme="sakura"');
      expect(markup).toContain('data-landing-mode="light"');
      expect(markup).toContain('data-landing-mode="dark"');
      expect(markup).toContain('data-landing-tint="sage"');
      expect(markup).toContain('data-landing-bg-toggle="true"');
      expect(markup).toContain('data-landing-hue="true"');

      for (const label of labels) {
        expect(markup).toContain(label);
      }
    }

    expect(decode(renderLanding({ locale: "en" }))).toContain(
      "Themes to express your vibe.",
    );
    expect(decode(renderLanding({ locale: "fr" }))).toContain(
      "Des thèmes pour exprimer ta vibe.",
    );
  });

  it("shows the full film grid with the five mock widgets in both locales", () => {
    const english = decode(renderLanding({ locale: "en" }));
    const french = decode(renderLanding({ locale: "fr" }));

    for (const markup of [english, french]) {
      expect(markup).not.toContain("<iframe");
      expect(markup).toContain("landing-film-preview-hero");
      expect(markup).toContain("landing-film-preview-canvas");
      expect(markup.match(/landing-preview-grid/g) ?? []).toHaveLength(2);

      const grid = markup.slice(markup.indexOf('data-film-grid="true"'));

      expect(grid).toContain("landing-profile-name");
      expect(grid).toContain("landing-profile-desc");
      expect(grid).toContain("landing-profile-handle");
      expect(grid).toContain("landing-profile-avatar");
      expect(grid.match(/data-placed="true"/g) ?? []).toHaveLength(5);
      expect(grid).not.toContain('data-placed="false"');

      const widgets = ["links", "text", "spotify", "image", "gallery"];
      const positions = widgets.map((widget) =>
        grid.indexOf(`data-film-widget="${widget}"`),
      );

      expect(positions.every((position) => position > -1)).toBe(true);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));

      expect(markup).toMatch(
        /<div[^>]*aria-hidden="true"[^>]*data-film-arrange-layer="true"/,
      );
      expect(markup).toMatch(
        /<div[^>]*aria-hidden="true"[^>]*data-film-cursor="true"/,
      );
    }

    for (const label of [
      "Léa Le Sommer",
      "Pages that look like their owner.",
      "tilink.app/lea",
      "Welcome",
      "A corner of the web all mine.",
      "Design, code, smoked tea",
      "Links",
      "Portfolio",
      "GitHub",
      "Letter",
      "Photo",
      "A corner of home",
      "Gallery",
      "Summer 2026",
      "Spotify",
      "Sunset",
      "Petit Biscuit",
    ]) {
      expect(english).toContain(label);
    }

    for (const label of [
      "Léa Le Sommer",
      "Des pages qui ressemblent à leur propriétaire.",
      "tilink.app/lea",
      "Bienvenue",
      "Un coin du web rien qu'à moi.",
      "Liens",
      "Lettre",
      "Photo",
      "Un coin de chez moi",
      "Galerie",
      "Été 2026",
      "Spotify",
      "Sunset",
      "Petit Biscuit",
    ]) {
      expect(french).toContain(label);
    }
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

describe("landing closing CTA", () => {
  it("renders the exact copy, micro line and guest CTAs in both locales", () => {
    const english = decode(finalCta(renderLanding({ locale: "en" })));

    expect(english).toContain("Your corner of the internet is waiting.");
    expect(english).toContain(
      "Free to start, nothing to install. You have your page in a few minutes.",
    );
    expect(english).toContain("Want to go further? Discover Tilink Premium");
    expect(english).toContain('href="/premium"');
    expect(english).toContain("landing-micro-check");
    expect(english).toContain("Free to start · nothing to install");
    expect(english.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(english).toContain("Create my page");
    expect(english).toContain("Sign in");
    expect(english).not.toContain(">My page<");

    const french = decode(finalCta(renderLanding({ locale: "fr" })));

    expect(french).toContain("Ton coin d'internet t'attend.");
    expect(french).toContain(
      "Gratuit pour commencer, aucune installation. Tu as ta page en quelques minutes.",
    );
    expect(french).toContain(
      "Envie d'aller plus loin ? Découvre Tilink Premium",
    );
    expect(french).toContain('href="/premium"');
    expect(french).toContain("landing-micro-check");
    expect(french).toContain("Gratuit pour commencer · aucune installation");
    expect(french.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(french).toContain("Créer ma page");
    expect(french).toContain("Se connecter");
    expect(french).not.toContain(">Ma page<");
  });

  it("shows a single dashboard CTA to signed-in owners in both locales", () => {
    const english = decode(
      finalCta(renderLanding({ dashboardHref: "/alice", locale: "en" })),
    );

    expect(english).toContain('href="/alice"');
    expect(english).toContain(">My page<");
    expect(english).toContain("Your corner of the internet is waiting.");
    expect(english).toContain("Want to go further? Discover Tilink Premium");
    expect(english).toContain('href="/premium"');
    expect(english).not.toContain("Create my page");
    expect(english).not.toContain("Sign in");
    expect(english).not.toContain('href="/login"');

    const french = decode(
      finalCta(
        renderLanding({ dashboardHref: "/onboarding/slug", locale: "fr" }),
      ),
    );

    expect(french).toContain('href="/onboarding/slug"');
    expect(french).toContain(">Ma page<");
    expect(french).toContain("Ton coin d'internet t'attend.");
    expect(french).toContain(
      "Envie d'aller plus loin ? Découvre Tilink Premium",
    );
    expect(french).toContain('href="/premium"');
    expect(french).not.toContain("Créer ma page");
    expect(french).not.toContain("Se connecter");
    expect(french).not.toContain('href="/login"');
  });

  it("stays after the film and before the footer", () => {
    const markup = renderLanding({ locale: "en" });
    const themes = markup.indexOf('data-film-step="themes"');
    const final = markup.indexOf('data-landing-film-final="true"');
    const footerIndex = markup.indexOf('data-landing-footer="true"');

    expect(themes).toBeGreaterThan(-1);
    expect(final).toBeGreaterThan(themes);
    expect(footerIndex).toBeGreaterThan(final);
    expect(markup.match(/data-landing-film-final="true"/g) ?? []).toHaveLength(
      1,
    );
    expect(markup).not.toContain("landing-premium-callout");
  });
});
