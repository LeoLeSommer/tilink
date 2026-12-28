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
  baseUrl = "https://tilink.app",
  dashboardHref = null,
  hasPage = false,
  locale = "en" as const,
}: {
  baseUrl?: string;
  dashboardHref?: string | null;
  hasPage?: boolean;
  locale?: "en" | "fr";
} = {}): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <LandingContent
        baseUrl={baseUrl}
        dashboardHref={dashboardHref}
        hasPage={hasPage}
      />
    </I18nProvider>,
  );
}

function decode(markup: string): string {
  return markup
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"');
}

function block(markup: string, attribute: string): string {
  const match = markup.match(
    new RegExp(`<section[^>]*${attribute}="true"[^>]*>[\\s\\S]*?<\\/section>`),
  );

  expect(match, attribute).not.toBeNull();

  return match![0];
}

function nav(markup: string): string {
  const match = markup.match(
    /<header[^>]*data-landing-nav="true"[^>]*>[\s\S]*?<\/header>/,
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

function scene(markup: string, name: string): string {
  const match = markup.match(
    new RegExp(
      `<section[^>]*data-landing-scene="${name}"[^>]*>[\\s\\S]*?<\\/section>`,
    ),
  );

  expect(match, name).not.toBeNull();

  return match![0];
}

describe("landing navigation", () => {
  it("routes guests to /login and signed-in owners to their page", () => {
    const english = nav(renderLanding({ locale: "en" }));

    expect(english.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(english).toContain("Create my page");
    expect(english).toContain("Sign in");
    expect(english).toContain('href="/premium"');
    expect(english).toContain("Tilink");
    expect(english).toContain("landing-nav-icon");
    expect(english).toContain("Premium");
    expect(english).toContain("landing-nav-signin");
    expect(english).not.toContain("Page builder");
    expect(english).not.toContain("Scene 01");

    const french = nav(renderLanding({ locale: "fr" }));

    expect(french.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(french).toContain("Créer ma page");
    expect(french).toContain("Se connecter");
    expect(french).toContain('href="/premium"');
    expect(french).toContain("Premium");
    expect(french).toContain("landing-nav-signin");
    expect(french).toContain("Tilink");
    expect(french).not.toContain("Créateur de page");
    expect(french).not.toContain("Scène 01");

    const owner = nav(
      renderLanding({ dashboardHref: "/alice", hasPage: true, locale: "en" }),
    );

    expect(owner).toContain('href="/alice"');
    expect(owner).toContain("My page");
    expect(owner).toContain('href="/premium"');
    expect(owner).not.toContain("Create my page");
    expect(owner).not.toContain("Sign in");
    expect(owner).not.toContain('href="/login"');

    const onboarding = nav(
      renderLanding({
        dashboardHref: "/onboarding/slug",
        hasPage: false,
        locale: "fr",
      }),
    );

    expect(onboarding).toContain('href="/onboarding/slug"');
    expect(onboarding).toContain("Ma page");
    expect(onboarding).not.toContain("Se connecter");
    expect(onboarding).not.toContain('href="/login"');
  });

  it("provides a skip link and a single focusable main target", () => {
    const markup = renderLanding({ locale: "en" });

    expect(markup).toContain('class="landing-skip" href="#landing-main"');
    expect(markup).toContain('id="landing-main"');
    expect(markup).toMatch(/<main[^>]*id="landing-main"[^>]*tabindex="-1"/);
    expect(markup.match(/data-landing-nav="true"/g) ?? []).toHaveLength(1);
    expect(markup).toMatch(
      /<header[^>]*data-landing-nav="true"[^>]*data-scrolled="false"/,
    );
    expect(markup).not.toContain("data-landing-compact-cta");
  });
});

describe("landing hero", () => {
  it("renders the new headline, lede, scroll cue and board in both locales", () => {
    const english = decode(
      block(renderLanding({ locale: "en" }), "data-landing-hero"),
    );

    expect(english).toContain("Everything");
    expect(english).toContain("in one link.");
    expect(english).toContain(
      "Your profile, links, images, music. A grid to compose, a theme to choose, one link to share.",
    );
    expect(english).toContain("Scroll to discover Tilink");
    expect(english).not.toContain("landing-marquee");
    expect(english).not.toContain("LINKS · PHOTOS · MUSIC · THEMES · VIDEOS");
    expect(english).toContain("landing-script");
    expect(english).not.toContain("landing-frame-handles");
    expect(english).not.toContain("landing-hero-rules");
    expect(english).toContain("landing-hero-frame");
    expect(english).toContain('data-page-board="true"');
    expect(english).not.toContain("landing-dock");

    const french = decode(
      block(renderLanding({ locale: "fr" }), "data-landing-hero"),
    );

    expect(french).toContain("Tout tient");
    expect(french).toContain("dans un lien.");
    expect(french).toContain(
      "Ton profil, tes liens, tes images, ta musique. Une grille à composer, un thème à choisir, un seul lien à partager.",
    );
    expect(french).toContain("Défile pour découvrir Tilink");
    expect(french).not.toContain("landing-marquee");
    expect(french).not.toContain("LIENS · PHOTOS · MUSIQUE · THÈMES · VIDÉOS");
    expect(french).toContain("landing-script");
  });

  it("invites guests to create a page or sign in on /login", () => {
    const hero = block(renderLanding({ locale: "en" }), "data-landing-hero");

    expect(hero.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(hero).toContain("Create my page");
    expect(hero).toContain("Sign in");
    expect(hero).not.toContain("landing-dock");

    const french = decode(
      block(renderLanding({ locale: "fr" }), "data-landing-hero"),
    );

    expect(french.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(french).toContain("Créer ma page");
    expect(french).toContain("Se connecter");
  });

  it("shows only the dashboard CTA to signed-in owners", () => {
    const hero = block(
      renderLanding({ dashboardHref: "/alice", hasPage: true, locale: "en" }),
      "data-landing-hero",
    );

    expect(hero).toContain('href="/alice"');
    expect(hero).toContain("My page");
    expect(hero).not.toContain("Create my page");
    expect(hero).not.toContain("Sign in");
    expect(hero).not.toContain('href="/login"');
  });
});

describe("landing four-scene film", () => {
  it("emits the four scenes in order with the new copy and full SSR state", () => {
    const markup = decode(renderLanding({ locale: "en" }));
    const film = markup.indexOf('data-landing-film="true"');

    expect(film).toBeGreaterThan(-1);
    expect(markup).toContain('data-active-step="hero"');
    expect(markup).not.toContain('data-motion="ready"');

    const markers = [
      'data-landing-scene="place"',
      'data-landing-scene="compose"',
      'data-landing-scene="themes"',
      'data-landing-scene="share"',
    ];
    const positions = markers.map((marker) => markup.indexOf(marker));

    expect(positions.every((position) => position > film)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));

    for (const [title, body] of [
      [
        "Set your pieces.",
        "Profile, links, photos, music: every widget finds its spot on the grid.",
      ],
      ["Move the lines.", "Grab, move, reorder. The grid follows your hand."],
      [
        "Change the mood.",
        "Many themes available. The whole page changes skin.",
      ],
      [
        "One link. That's it.",
        "Your page is publicly accessible. Share it anywhere.",
      ],
    ]) {
      expect(markup).toContain(title);
      expect(markup).toContain(body);
    }

    // The first copy block is the full revealed state for SSR and reduced motion.
    const copySteps = markup.match(/data-copy-step="3"/g) ?? [];

    expect(copySteps).toHaveLength(4);
  });

  it("renders the exact French scene copy", () => {
    const markup = decode(renderLanding({ locale: "fr" }));

    for (const [title, body] of [
      [
        "Pose tes pièces.",
        "Profil, liens, photos, musique : chaque widget trouve sa place sur la grille.",
      ],
      [
        "Bouge les lignes.",
        "Attrape, déplace, réordonne. La grille suit ta main.",
      ],
      [
        "Change d'humeur.",
        "De nombreux thèmes disponibles. Toute la page change de peau.",
      ],
      [
        "Un lien. C'est tout.",
        "Ta page est accessible publiquement. Partage-la partout.",
      ],
    ]) {
      expect(markup).toContain(title);
      expect(markup).toContain(body);
    }
  });

  it("uses the fictional singer Miku as the mock page persona", () => {
    const english = decode(renderLanding({ locale: "en" }));

    expect(english).toContain("Virtual singer and songwriter.");
    expect(english).toContain("My links");
    expect(english).toContain("Neon Pulse");
    expect(english).toContain("Shows");
    expect(english).toContain("Channel");
    expect(english).toContain("Shop");
    expect(english).toContain("Tokyo live");
    expect(english).toContain("Tickets");
    expect(english).toContain("Express your vibe!");
    expect(
      english.match(/data-page-widget="social-instagram"/g) ?? [],
    ).toHaveLength(4);
    expect(english.match(/landing-profile-avatar-art/g) ?? []).toHaveLength(4);
    expect(english).toContain("tilink.app/mon-lien");
    expect(english).not.toContain("/examples/miku.webp");
    expect(english).not.toContain("miku-guitar");
    expect(english).not.toContain('data-page-widget="image"');

    for (const stale of [
      "Léa",
      "Le Sommer",
      "tilink.app/lea",
      "github/lea",
      "lettre.lea.fr",
      "lea.fr",
      "Portfolio",
      "GitHub",
      "Letter",
      "Sunset",
      "Petit Biscuit",
    ]) {
      expect(english).not.toContain(stale);
    }

    const french = decode(renderLanding({ locale: "fr" }));

    expect(french).toContain("Chanteuse virtuelle et compositrice.");
    expect(french).toContain("Mes liens");
    expect(french).toContain("Neon Pulse");
    expect(french).toContain("Concerts");
    expect(french).toContain("Chaîne");
    expect(french).toContain("Boutique");
    expect(french).toContain("Live à Tokyo");
    expect(french).toContain("Billets");
    expect(french).toContain("Exprimez votre vibe !");
    expect(
      french.match(/data-page-widget="social-linkedin"/g) ?? [],
    ).toHaveLength(4);
    expect(french).not.toContain("miku-guitar");

    for (const stale of [
      "Léa",
      "Le Sommer",
      "tilink.app/lea",
      "github/lea",
      "lettre.lea.fr",
      "lea.fr",
      "Portfolio",
      "GitHub",
      "Lettre",
      "Sunset",
      "Petit Biscuit",
    ]) {
      expect(french).not.toContain(stale);
    }
  });

  it("mounts one live ThemePreview, the dock inert, and complete boards in both locales", () => {
    for (const locale of ["en", "fr"] as const) {
      const markup = decode(renderLanding({ locale }));
      const themes = scene(markup, "themes");
      const dock = themes.match(/<div[^>]*data-landing-dock="true"[^>]*>/);

      expect(markup.match(/data-landing-preview="true"/g) ?? []).toHaveLength(
        1,
      );
      expect(dock).not.toBeNull();
      expect(dock![0]).toContain('class="landing-theme-dock"');
      expect(dock![0]).toContain("inert");
      expect(themes.match(/class="landing-dock"/g) ?? []).toHaveLength(1);
      expect(themes).toContain('data-landing-theme="basic"');
      expect(themes).toContain('data-landing-theme="pool"');
      expect(themes).not.toContain('data-landing-theme="stripes"');
      expect(themes).toContain('data-landing-theme="aquarelle"');
      expect(themes).toContain('data-landing-theme="sakura"');
      expect(themes).toContain('data-landing-mode="light"');
      expect(themes).toContain('data-landing-mode="dark"');
      expect(themes).toContain('data-landing-tint="sage"');
      expect(themes).toContain('data-landing-bg-toggle="true"');
      expect(themes).toContain('data-landing-hue="true"');

      expect(markup.match(/data-page-board="true"/g) ?? []).toHaveLength(4);
      expect(markup.match(/data-page-widget="links"/g) ?? []).toHaveLength(4);
      expect(markup.match(/data-placed="true"/g) ?? []).toHaveLength(36);
      expect(markup).not.toContain('data-placed="false"');
      expect(markup).not.toContain('data-page-widget="image"');
      expect(markup).not.toContain("<iframe");
      expect(markup).toContain('role="img"');
      expect(markup).toContain("landing-preview");
      expect(markup).toContain("Miku");
    }

    expect(decode(renderLanding({ locale: "en" }))).toContain(
      "Live preview of a Tilink page",
    );
    expect(decode(renderLanding({ locale: "fr" }))).toContain(
      "Aperçu vivant d'une page Tilink",
    );
  });

  it("keeps the dock controls labelled in both locales", () => {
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

      for (const label of labels) {
        expect(markup).toContain(label);
      }
    }
  });

  it("exposes every preview anchor and leaves the single traveler to hydration", () => {
    const markup = renderLanding({ locale: "en" });

    for (const anchor of ["hero", "place", "compose", "themes"]) {
      expect(markup).toContain(`data-landing-anchor="${anchor}"`);
    }

    expect(markup).not.toContain('data-landing-anchor="share"');
    expect(markup).toContain("landing-hero-frame-wrap");
    expect(markup.match(/data-page-board="true"/g) ?? []).toHaveLength(4);
    expect(markup).not.toContain("data-landing-traveler");
    expect(markup).not.toContain("data-motion");
  });

  it("exposes both the arrangement cursor layer and the single-line share URL", () => {
    const markup = decode(renderLanding({ locale: "en" }));
    const compose = scene(markup, "compose");
    const share = scene(markup, "share");

    expect(compose).toContain('data-landing-stage="compose"');
    expect(compose).toContain("landing-compose-layer");
    expect(compose).toContain("landing-compose-cursor");
    expect(share).toContain("landing-share-url");
    expect(share).toContain("tilink.app/");
    expect(share).toContain(">mon-lien<");
    expect(share).not.toContain("data-page-board");
    expect(share).not.toContain("landing-share-card");
  });

  it("builds the preview handle and share URL from APP_URL", () => {
    const markup = decode(
      renderLanding({ baseUrl: "https://demo.example.com/" }),
    );
    const share = scene(markup, "share");

    expect(markup).toContain("demo.example.com/mon-lien");
    expect(markup).not.toContain("tilink.app");
    expect(share).toContain("demo.example.com/");
    expect(share).toContain(">mon-lien<");
  });
});

describe("landing closing CTA and footer", () => {
  it("renders the final copy and guest CTAs in both locales", () => {
    const english = decode(
      block(renderLanding({ locale: "en" }), "data-landing-final"),
    );

    expect(english).toContain("Your corner of the internet");
    expect(english).toContain("is ready.");
    expect(english).toContain("landing-script");
    expect(english).not.toContain("landing-final-mark");
    expect(english).toContain(
      "Free to start, nothing to install. You have your page in a few minutes.",
    );
    expect(english).toContain("Want to go further? Discover Tilink Premium");
    expect(english).toContain(
      'class="landing-btn landing-btn-ghost landing-final-premium"',
    );
    expect(english).toContain('href="/premium"');
    expect(english).toContain("Free to start · nothing to install");
    expect(english.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(english).toContain("Create my page");
    expect(english).toContain("Sign in");

    const french = decode(
      block(renderLanding({ locale: "fr" }), "data-landing-final"),
    );

    expect(french).toContain("Ton coin d'internet");
    expect(french).toContain("est prêt.");
    expect(french).toContain("landing-script");
    expect(french).toContain(
      "Gratuit pour commencer, aucune installation. Tu as ta page en quelques minutes.",
    );
    expect(french).toContain(
      "Envie d'aller plus loin ? Découvre Tilink Premium",
    );
    expect(french).toContain(
      'class="landing-btn landing-btn-ghost landing-final-premium"',
    );
    expect(french).toContain('href="/premium"');
    expect(french.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(french).toContain("Créer ma page");
    expect(french).toContain("Se connecter");
  });

  it("routes signed-in owners to their page from the closing CTA", () => {
    const english = decode(
      block(
        renderLanding({ dashboardHref: "/alice", locale: "en" }),
        "data-landing-final",
      ),
    );

    expect(english).toContain('href="/alice"');
    expect(english).toContain("My page");
    expect(english).toContain("Your corner of the internet");
    expect(english).not.toContain("Create my page");
    expect(english).not.toContain("Sign in");
    expect(english).not.toContain('href="/login"');

    const french = decode(
      block(
        renderLanding({ dashboardHref: "/onboarding/slug", locale: "fr" }),
        "data-landing-final",
      ),
    );

    expect(french).toContain('href="/onboarding/slug"');
    expect(french).toContain("Ma page");
    expect(french).toContain("Ton coin d'internet");
    expect(french).not.toContain("Créer ma page");
    expect(french).not.toContain("Se connecter");
    expect(french).not.toContain('href="/login"');
  });

  it("keeps the final CTA and footer after the four scenes", () => {
    const markup = renderLanding({ locale: "en" });
    const share = markup.indexOf('data-landing-scene="share"');
    const final = markup.indexOf('data-landing-final="true"');
    const footerIndex = markup.indexOf('data-landing-footer="true"');

    expect(share).toBeGreaterThan(-1);
    expect(final).toBeGreaterThan(share);
    expect(footerIndex).toBeGreaterThan(final);
    expect(markup.match(/data-landing-final="true"/g) ?? []).toHaveLength(1);
  });

  it("shows two /login CTAs for guests in the footer and one dashboard CTA for owners", () => {
    const english = decode(footer(renderLanding({ locale: "en" })));

    expect(english.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(english).toContain("Create my page");
    expect(english).toContain("Sign in");
    expect(english).toContain("Tilink");
    expect(english).toContain("Your personal space, on one page.");
    expect(english).toContain('class="landing-footer-premium" href="/premium"');
    expect(english).toContain("Discover Premium");

    const french = decode(footer(renderLanding({ locale: "fr" })));

    expect(french.match(/href="\/login"/g) ?? []).toHaveLength(2);
    expect(french).toContain("Créer ma page");
    expect(french).toContain("Se connecter");
    expect(french).toContain("Votre espace personnel, en une page.");
    expect(french).toContain('class="landing-footer-premium" href="/premium"');
    expect(french).toContain("Découvrir Premium");

    const owner = footer(
      renderLanding({ dashboardHref: "/alice", locale: "en" }),
    );

    expect(owner).toContain('href="/alice"');
    expect(owner).toContain("My page");
    expect(owner).toContain('href="/premium"');
    expect(owner).toContain("Discover Premium");
    expect(owner).not.toContain('href="/login"');
    expect(owner).not.toContain("Sign in");
  });

  it("lists the legal, FAQ and contact links in the footer in both locales", () => {
    const english = decode(footer(renderLanding({ locale: "en" })));

    expect(english).toContain('class="landing-shell landing-footer-legal"');
    expect(english).toContain('aria-label="Legal information"');
    expect(english).toContain('href="/legal/notice"');
    expect(english).toContain("Legal notice");
    expect(english).toContain('href="/legal/terms"');
    expect(english).toContain(">Terms<");
    expect(english).toContain('href="/legal/privacy"');
    expect(english).toContain(">Privacy<");
    expect(english).toContain('href="/faq"');
    expect(english).toContain(">FAQ<");
    expect(english).toContain('href="/contact"');
    expect(english).toContain(">Contact<");

    const french = decode(footer(renderLanding({ locale: "fr" })));

    expect(french).toContain('aria-label="Informations légales"');
    expect(french).toContain('href="/legal/notice"');
    expect(french).toContain("Mentions légales");
    expect(french).toContain('href="/legal/terms"');
    expect(french).toContain("CGU/CGV");
    expect(french).toContain('href="/legal/privacy"');
    expect(french).toContain("Confidentialité");
    expect(french).toContain('href="/faq"');
    expect(french).toContain(">FAQ<");
    expect(french).toContain('href="/contact"');
    expect(french).toContain(">Contact<");
  });
});
