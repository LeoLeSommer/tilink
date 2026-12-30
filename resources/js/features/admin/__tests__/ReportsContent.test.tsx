import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    children?: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  usePage: () => ({ props: { csrfToken: "csrf-token" } }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import ReportsContent from "@/features/admin/components/ReportsContent";
import { formatReportDate } from "@/features/admin/helpers";
import type { AbuseReportRow } from "@/features/admin/types";
import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";

const REPORTS: AbuseReportRow[] = [
  {
    id: 12,
    pageSlug: "boutique",
    pageSuspended: true,
    reason: "spam",
    details:
      "Line one\nLine two with a very long unbroken token aaaaaaaaaaaaaaaa",
    reporterEmail: "reporter@example.com",
    createdAt: "2026-12-15T12:00:00Z",
  },
  {
    id: 11,
    pageSlug: "hello",
    pageSuspended: false,
    reason: "harassment",
    details: "Mean content",
    reporterEmail: null,
    createdAt: "2026-12-14T09:30:00Z",
  },
];

function renderReports(
  locale: SupportedLanguage,
  reports: AbuseReportRow[],
): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <ReportsContent locale={locale} reports={reports} />
    </I18nProvider>,
  );
}

describe("ReportsContent", () => {
  it("renders open reports as cards with slug link, chips, details, email, date and actions", () => {
    const markup = renderReports("fr", REPORTS);

    expect(markup).toContain("Signalements");
    expect(markup).toContain("Signalements ouverts");
    expect(markup).toContain('href="/boutique"');
    expect(markup).toContain("/boutique");
    expect(markup).toContain('href="/hello"');
    expect(markup).toContain("Spam ou arnaque");
    expect(markup).toContain("Harcèlement ou menaces");
    expect(markup.match(/>Suspendue</g) ?? []).toHaveLength(1);
    expect(markup).toContain("Line one\nLine two");
    expect(markup).toContain("whitespace-pre-wrap");
    expect(markup).toContain("break-words");
    expect(markup).toContain('href="mailto:reporter@example.com"');
    expect(markup.match(/E-mail du signalant/g) ?? []).toHaveLength(1);
    expect(markup).toContain('dateTime="2026-12-15T12:00:00Z"');
    expect(markup).toContain(formatReportDate("2026-12-15T12:00:00Z", "fr"));
    expect(markup).toContain('action="/admin/reports/12/dismiss"');
    expect(markup).toContain('action="/admin/reports/12/suspend"');
    expect(markup).toContain("Classer sans suite");
    expect(markup).toContain("Suspendre la page");
    expect(markup).toContain('name="_token"');
    expect(markup).toContain("bg-destructive");
    expect(markup).toContain("h-10 w-full");
    expect(markup).toContain("sm:h-9 sm:w-auto");
    expect(markup).toContain("flex flex-col gap-2 sm:flex-row");
  });

  it("renders the English labels and an accessible time element", () => {
    const markup = renderReports("en", REPORTS);

    expect(markup).toContain("Open reports");
    expect(markup).toContain("Spam or scam");
    expect(markup).toContain("Suspended");
    expect(markup).toContain("Reporter email");
    expect(markup).toContain("Suspend page");
    expect(markup).toContain("Dismiss");
    expect(markup).toContain("Reported on");
  });

  it("renders an empty state with no card actions", () => {
    const fr = renderReports("fr", []);

    expect(fr).toContain("Aucun signalement en attente");
    expect(fr).toContain(
      "Les signalements envoyés depuis les pages publiques apparaîtront ici.",
    );
    expect(fr).not.toContain("<form");
    expect(fr).not.toContain("Suspendre la page");

    const en = renderReports("en", []);
    expect(en).toContain("No open reports");
    expect(en).not.toContain("<form");
  });
});
