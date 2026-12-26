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
      auth: { user: null },
      mediaBaseUrl: "",
      premium: pageState.premium,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import StatsPanel, {
  StatsContent,
} from "@/features/home/components/StatsPanel";
import { formatCount, type StatsData } from "@/features/home/helpers/stats";
import type { SupportedLanguage } from "@/i18n";
import Providers from "@/shared/components/Providers";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {
    "card-a": { type: "link", url: "https://example.com", label: "Docs" },
    "card-text": { type: "text", text: "Hello" },
  },
};

const stats: StatsData = {
  days: 7,
  views: {
    total: 1234,
    series: [
      { day: "2026-12-12", count: 0 },
      { day: "2026-12-13", count: 2 },
      { day: "2026-12-14", count: 4 },
      { day: "2026-12-15", count: 8 },
      { day: "2026-12-16", count: 16 },
      { day: "2026-12-17", count: 32 },
      { day: "2026-12-18", count: 64 },
    ],
  },
  referrers: [
    { host: "", count: 5 },
    { host: "example.com", count: 3 },
  ],
  countries: [
    { code: "FR", count: 6 },
    { code: "DE", count: 2 },
  ],
  clicks: [
    { card: "card-a", count: 4 },
    { card: "gone", count: 2 },
  ],
};

function renderPanel(locale: "en" | "fr" = "en"): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale={locale}>
        <StatsPanel />
      </Providers>
    </PageDocumentProvider>,
  );
}

function renderContent(
  data: StatsData = stats,
  locale: SupportedLanguage = "en",
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <StatsContent data={data} document={pageDocument} locale={locale} />
    </Providers>,
  );
}

function bars(markup: string): string[] {
  return markup.match(/data-slot="stats-bar"/g) ?? [];
}

describe("StatsPanel", () => {
  it("shows the locked statistics row linking to premium for free owners", () => {
    pageState.premium = false;
    const markup = renderPanel("en");

    expect(markup).toContain("Statistics");
    expect(markup).toContain("Premium");
    expect(markup).toContain("lucide-lock");
    expect(markup).toContain('href="/premium"');
    expect(markup).not.toContain('data-slot="stats-bar"');
    expect(markup).not.toContain('data-slot="stats-total"');
    expect(markup).not.toContain("7 days");

    const french = renderPanel("fr");
    expect(french).toContain("Statistiques");
    expect(french).toContain('href="/premium"');
  });

  it("marks the statistics section label as an h2 heading", () => {
    pageState.premium = false;
    const freeMarkup = renderPanel("en");
    expect(
      (freeMarkup.match(/<h2[^>]*>[\s\S]*?<\/h2>/g) ?? []).some((heading) =>
        heading.includes("Statistics"),
      ),
    ).toBe(true);

    pageState.premium = true;
    const premiumMarkup = renderPanel("en");
    expect(premiumMarkup).toMatch(
      /<h2><button[^>]*aria-expanded="false"[\s\S]*?Statistics[\s\S]*?<\/button><\/h2>/,
    );
  });

  it("shows the expandable statistics row to premium owners without a lock", () => {
    pageState.premium = true;
    const markup = renderPanel("en");

    expect(markup).toContain("Statistics");
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain("lucide-lock");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain('data-slot="stats-bar"');
  });
});

describe("StatsContent", () => {
  it("renders totals, bars, lists and resolved labels from fixture data", () => {
    const markup = renderContent();

    expect(markup).toContain('data-slot="stats-total"');
    expect(markup).toContain("1,234");
    expect(bars(markup)).toHaveLength(stats.views.series.length);
    expect(markup).toContain('title="2026-12-18: 64 views"');
    expect(markup).toContain('aria-label="2026-12-18: 64 views"');
    expect(markup).toContain('style="height:100%"');
    expect(markup).toContain('style="height:0%"');

    expect(markup).toContain("Top referrers");
    expect(markup).toContain("Direct");
    expect(markup).toContain("example.com");
    expect(markup).toContain("Top countries");
    expect(markup).toContain("France");
    expect(markup).toContain("Germany");
    expect(markup).toContain("Top clicked links");
    expect(markup).toContain("Docs");
    expect(markup).toContain("Deleted link");
    expect(markup).toContain(formatCount(5, "en"));
  });

  it("localizes numbers, country names and fallback labels in French", () => {
    const markup = renderContent(stats, "fr");

    expect(markup).toContain(formatCount(1234, "fr"));
    expect(markup).toContain("Vues par jour");
    expect(markup).toContain(formatCount(1234, "fr"));
    expect(markup).toContain("France");
    expect(markup).toContain("Allemagne");
    expect(markup).toContain("Direct");
    expect(markup).toContain("Lien supprimé");
    expect(markup).toContain("Principales provenances");
    expect(markup).toContain("Principaux pays");
    expect(markup).toContain("Liens les plus cliqués");
  });

  it("falls back to the raw country code when Intl.DisplayNames is unavailable", () => {
    const original = Object.getOwnPropertyDescriptor(Intl, "DisplayNames");
    Object.defineProperty(Intl, "DisplayNames", {
      configurable: true,
      value: undefined,
      writable: true,
    });

    try {
      const markup = renderContent();

      expect(markup).toContain(">FR<");
      expect(markup).toContain(">DE<");
      expect(markup).not.toContain("France");
    } finally {
      if (original) {
        Object.defineProperty(Intl, "DisplayNames", original);
      }
    }
  });
});
