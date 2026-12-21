import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pageState = vi.hoisted(() => ({ premium: false }));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
  usePage: () => ({
    props: {
      auth: {
        user: { id: 1, email: "owner@example.com", name: "Owner" },
      },
      mediaBaseUrl: "",
      pageUrl: "https://tilink.test/hello",
      premium: pageState.premium,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import SettingsPanel from "@/features/home/components/SettingsPanel";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";
import { hexToHue } from "@/themes/themeColor";
import { DEFAULT_TINTS, deriveHueTint, getTint } from "@/themes/themeTokens";

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

function render(
  locale: "en" | "fr" = "en",
  theme: PageDocument["theme"] = pageDocument.theme,
  premium = false,
): string {
  pageState.premium = premium;
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={{ ...pageDocument, theme }}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale={locale}>
        <ThemeProvider>
          <SettingsPanel onOpenChange={vi.fn()} open toggleDisabled={false} />
        </ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

function scrollContainer(markup: string): string {
  const start = markup.search(/<div[^>]*overflow-y-auto/);
  expect(start).toBeGreaterThan(-1);

  const tagPattern = /<\/?div\b[^>]*>/g;
  tagPattern.lastIndex = start;
  let depth = 0;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(markup)) !== null) {
    if (match[0].startsWith("</")) {
      depth -= 1;
    } else if (!match[0].endsWith("/>")) {
      depth += 1;
    }

    if (depth === 0) {
      return markup.slice(start, tagPattern.lastIndex);
    }
  }

  throw new Error("Unclosed scroll container");
}

describe("SettingsPanel", () => {
  it("shows only the active theme in the panel until the gallery opens", () => {
    const markup = render();

    expect(markup).toContain('aria-label="Basic"');
    expect(markup).not.toContain('aria-label="Hippie"');
    expect(markup).not.toContain("Choose a theme");
  });

  it("renders the change-theme button with its localized label", () => {
    expect(render("en")).toContain('aria-label="Change theme"');
    expect(render("fr")).toContain('aria-label="Changer de thème"');
  });

  it("shows the Tilink wordmark, page address and copy-link button in the footer", () => {
    const markup = render("en");
    const footer = markup.slice(
      markup.indexOf("<footer"),
      markup.indexOf("</footer>"),
    );

    expect(footer).toContain("Tilink");
    expect(footer).toContain("https://tilink.test/hello");
    expect(footer).toContain('aria-label="Copy page link"');
    expect(footer).toContain('aria-live="polite"');

    const frenchMarkup = render("fr");
    const frenchFooter = frenchMarkup.slice(
      frenchMarkup.indexOf("<footer"),
      frenchMarkup.indexOf("</footer>"),
    );
    expect(frenchFooter).toContain("Tilink");
    expect(frenchFooter).toContain("https://tilink.test/hello");
    expect(frenchFooter).toContain('aria-label="Copier le lien de la page"');

    const scroll = scrollContainer(markup);
    expect(scroll).not.toContain("Tilink");
    expect(scroll).not.toContain("https://tilink.test/hello");
    expect(scroll).not.toContain('aria-label="Copy page link"');
  });

  it("pins the account block in a footer outside the scroll container", () => {
    const markup = render();
    const footerStart = markup.indexOf("<footer");
    const footerEnd = markup.indexOf("</footer>");
    expect(footerStart).toBeGreaterThan(-1);
    expect(footerEnd).toBeGreaterThan(footerStart);

    const footer = markup.slice(footerStart, footerEnd);
    expect(footer).toContain("owner@example.com");
    expect(footer).toContain("Sign out");

    const scroll = scrollContainer(markup);
    expect(scroll).not.toContain("owner@example.com");
    expect(scroll).not.toContain("Sign out");
    expect(scroll.indexOf('aria-label="Basic"')).toBeGreaterThan(-1);
  });

  it("links the account footer to the premium page and flags active subscriptions", () => {
    const free = render();
    const freeFooter = free.slice(
      free.indexOf("<footer"),
      free.indexOf("</footer>"),
    );
    expect(freeFooter).toContain('href="/premium"');
    expect(freeFooter).toContain("Premium");
    expect(freeFooter).not.toContain("Active");

    const premium = render("en", pageDocument.theme, true);
    const premiumFooter = premium.slice(
      premium.indexOf("<footer"),
      premium.indexOf("</footer>"),
    );
    expect(premiumFooter).toContain('href="/premium"');
    expect(premiumFooter).toContain("Premium");
    expect(premiumFooter).toContain("Active");
  });

  it("renders the continuous hue slider for tintable themes", () => {
    const markup = render();
    const presetHue = hexToHue(getTint(DEFAULT_TINTS.basic).light);

    expect(markup).toContain('type="range"');
    expect(markup).toContain('class="hue-slider min-w-0 flex-1"');
    expect(markup).toContain(
      `--hue-color:${deriveHueTint(presetHue, "light")}`,
    );
    expect(markup).toContain('min="0"');
    expect(markup).toContain('max="359"');
    expect(markup).toContain('step="1"');
    expect(markup).toContain('aria-label="Custom hue"');
    expect(markup).toContain(`aria-valuetext="${presetHue}°"`);
    expect(render("fr")).toContain('aria-label="Teinte personnalisée"');
  });

  it("does not render the hue slider for fixed-palette themes", () => {
    const markup = render("en", {
      themeId: "pop-punk",
      mode: "dark",
    });

    expect(markup).not.toContain('type="range"');
    expect(markup).not.toContain("Custom hue");
  });

  it("marks no preset swatch pressed while a custom hue is active", () => {
    const withPreset = render("en", {
      themeId: "basic",
      mode: "light",
      tint: "sage",
    });
    expect(withPreset).toContain('aria-label="Sage" aria-pressed="true"');

    const withHue = render("en", {
      themeId: "basic",
      mode: "light",
      tintHue: 210,
    });
    expect(withHue).toContain('aria-valuetext="210°"');
    expect(withHue).not.toMatch(
      /aria-label="(Sage|Ocean|Plum|Terracotta|Amber|Rose)"[^>]*aria-pressed="true"/,
    );
  });

  it("applies the global preset to another active theme's swatch", () => {
    const markup = render("en", {
      themeId: "dots",
      mode: "light",
      tint: "sage",
    });

    expect(markup).toContain('aria-label="Sage" aria-pressed="true"');
    expect(markup).not.toContain('aria-label="Ocean" aria-pressed="true"');
  });

  it("renders the tint heading without the active theme suffix", () => {
    const markup = render("en");

    expect(markup).toContain(">Dominant color<");
    expect(markup).not.toContain("— Basic");
  });

  it("shows the active wallpaper preview picker for free owners", () => {
    const markup = render();
    const start = markup.indexOf(">Wallpaper<");
    expect(start).toBeGreaterThan(-1);
    const wallpaperSection = markup.slice(start);

    expect(wallpaperSection).toContain("Premium");
    expect(wallpaperSection).toContain("lucide-lock");
    expect(wallpaperSection).toContain("Choose an image");
    expect(wallpaperSection).not.toContain("Remove</button>");
    expect(markup).not.toContain('type="file"');
    expect(markup).not.toContain("Available with Premium");

    const french = render("fr");
    expect(french).toContain(">Fond d&#x27;écran<");
    expect(french).toContain("Choisir une image");
    expect(french).not.toContain("Retirer</button>");
    expect(french).not.toContain("Disponible avec Premium");
  });

  it("keeps the wallpaper picker unlocked for premium owners", () => {
    const markup = render("en", pageDocument.theme, true);

    expect(markup).toContain("Choose an image");
    expect(markup).toContain("Remove");
    expect(markup).not.toContain("lucide-lock");
  });

  it("does not show the premium preview banner without an active preview", () => {
    const markup = render();

    expect(markup).not.toContain("Premium preview");
    expect(markup).not.toContain("Unlock");
  });

  it("shows the locked statistics row linking to premium for free owners", () => {
    const markup = render("en");
    const scroll = scrollContainer(markup);

    expect(scroll).toContain("Statistics");
    expect(scroll).toContain('href="/premium"');
    expect(scroll).toContain("lucide-lock");

    expect(render("fr")).toContain("Statistiques");
  });
});
