import { renderToStaticMarkup } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children?: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}));

import FunnelContent from "@/features/admin/components/FunnelContent";
import { formatConversion, formatCount } from "@/features/admin/helpers";
import type { FunnelSource, FunnelStep } from "@/features/admin/types";
import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";

const POPULATED_STEPS: FunnelStep[] = [
  { key: "visit", count: 1000 },
  { key: "login", count: 32 },
  { key: "slug", count: 16 },
  { key: "edited", count: 8 },
  { key: "trial", count: 0 },
  { key: "premium", count: 4 },
];

const POPULATED_SOURCES: FunnelSource[] = [
  { source: "instagram", visits: 600, signups: 20, trials: 0, premiums: 2 },
  { source: "", visits: 400, signups: 12, trials: 0, premiums: 2 },
  {
    source:
      "newsletter-campaign-with-a-very-long-utm-source-string-2026-winter-launch",
    visits: 120,
    signups: 5,
    trials: 0,
    premiums: 0,
  },
];

const ZERO_STEPS: FunnelStep[] = POPULATED_STEPS.map((step) => ({
  key: step.key,
  count: 0,
}));

function renderContent(options: {
  locale: SupportedLanguage;
  rangeDays?: 7 | 30 | 90;
  steps?: FunnelStep[];
  sources?: FunnelSource[];
}): string {
  return renderToStaticMarkup(
    <I18nProvider locale={options.locale}>
      <FunnelContent
        locale={options.locale}
        rangeDays={options.rangeDays ?? 30}
        sources={options.sources ?? POPULATED_SOURCES}
        steps={options.steps ?? POPULATED_STEPS}
      />
    </I18nProvider>,
  );
}

describe("FunnelContent", () => {
  it("renders funnel steps in order with counts and ratios from the previous step", () => {
    const fr = renderContent({ locale: "fr" });
    const labels = [
      "Visites",
      "Inscriptions",
      "Slug choisi",
      "Page éditée",
      "Essai démarré",
      "Premium activé",
    ].map((label) => fr.indexOf(`>${label}</span>`));

    for (const position of labels) {
      expect(position).toBeGreaterThan(-1);
    }
    for (let index = 1; index < labels.length; index += 1) {
      expect(labels[index]).toBeGreaterThan(labels[index - 1] ?? 0);
    }

    expect(fr).toContain(formatCount(1000, "fr"));
    expect(fr).toContain(formatConversion(32, 1000, "fr") as string);
    expect(fr).toContain("3,2");
    expect(fr).toContain("tabular-nums");
    expect(fr).toContain("font-semibold");
    expect(fr).toContain("sm:grid-cols-[minmax(0,1fr)_6rem_9rem]");
    // Previous step is 0 for premium (after trial=0) so ratio falls back to a dash.
    expect(fr).toContain("—");

    const en = renderContent({ locale: "en" });
    expect(en).toContain(formatConversion(32, 1000, "en") as string);
    expect(en).toContain(">3.2%</span>");
  });

  it("renders the sources table with a labelled direct row and truncated long sources", () => {
    const markup = renderContent({ locale: "fr" });

    expect(markup).toContain('title="Direct / organique"');
    expect(markup).toContain(">Direct / organique</p>");
    expect(markup).toContain('title="instagram"');
    expect(markup).toContain("truncate");
    const longSource = POPULATED_SOURCES[2]?.source ?? "";
    expect(markup).toContain(`title="${longSource}"`);
    expect(markup).toContain(
      "sm:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]",
    );
    expect(markup).toContain("grid-cols-2");

    const en = renderContent({ locale: "en" });
    expect(en).toContain(">Direct / organic</p>");
  });

  it("marks only the active range link with aria-current=page using >=32px shared button styles", () => {
    const markup = renderContent({ locale: "fr", rangeDays: 7 });

    for (const days of [7, 30, 90]) {
      expect(markup).toContain(`href="/admin/funnel?days=${days}"`);
    }

    const links = markup.match(/<a[^>]*>[^<]*<\/a>/g) ?? [];
    const rangeLinks = links.filter((anchor) =>
      anchor.includes("/admin/funnel?days="),
    );
    expect(rangeLinks).toHaveLength(3);

    for (const link of rangeLinks) {
      expect(link).toContain("h-10");
      if (link.includes("days=7")) {
        expect(link).toContain('aria-current="page"');
        expect(link).toContain(">7 jours</a>");
      } else {
        expect(link).not.toContain("aria-current");
      }
    }
  });

  it("distinguishes a globally empty period from an empty source list with funnel activity", () => {
    const globalEmpty = renderContent({
      locale: "fr",
      steps: ZERO_STEPS,
      sources: [],
    });
    expect(globalEmpty).toContain("Aucune donnée pour cette période");
    expect(globalEmpty).toContain(
      "Aucune source enregistrée pour cette période",
    );

    const enEmpty = renderContent({
      locale: "en",
      steps: ZERO_STEPS,
      sources: [],
    });
    expect(enEmpty).toContain("No data for this period");

    const sourcesOnlyEmpty = renderContent({
      locale: "fr",
      steps: POPULATED_STEPS,
      sources: [],
    });
    expect(sourcesOnlyEmpty).not.toContain("Aucune donnée pour cette période");
    expect(sourcesOnlyEmpty).toContain(
      "Aucune visite, inscription ou conversion par source sur cette période",
    );
    expect(sourcesOnlyEmpty).toContain(">Visites</span>");
  });
});
