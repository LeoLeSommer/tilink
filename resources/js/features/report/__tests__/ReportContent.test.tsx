import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => ({
  errors: {} as Record<string, string>,
  processing: false,
}));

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
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    post: vi.fn(),
    processing: mockState.processing,
    errors: mockState.errors,
  }),
  usePage: () => ({ props: { csrfToken: "csrf-token" } }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import ReportContent from "@/features/report/components/ReportContent";
import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";

function renderReport(
  options: {
    locale?: SupportedLanguage;
    pageName?: string | null;
    sent?: boolean;
  } = {},
): string {
  const { locale = "en", pageName = "Taylor", sent = false } = options;

  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <ReportContent pageName={pageName} sent={sent} slug="hello" />
    </I18nProvider>,
  );
}

beforeEach(() => {
  mockState.errors = {};
  mockState.processing = false;
});

describe("ReportContent", () => {
  it("renders the empty form with labels above controls, reasons and helper copy", () => {
    const markup = renderReport();

    expect(markup).toContain("Report this page");
    expect(markup).toContain("Taylor (/hello)");
    expect(markup).toContain('action="/report/hello"');
    expect(markup).toContain('method="post"');
    expect(markup).toContain('name="_token"');
    expect(markup).toContain('value="csrf-token"');
    expect(markup).toContain('for="report-reason"');
    expect(markup).toContain('for="report-details"');
    expect(markup).toContain('for="report-email"');
    expect(markup).toContain("<select");
    expect(markup).toContain('name="reason"');
    for (const reason of [
      "illegal",
      "impersonation",
      "harassment",
      "spam",
      "other",
    ]) {
      expect(markup).toContain(`value="${reason}"`);
    }
    expect(markup).toContain("Illegal content");
    expect(markup).toContain("<textarea");
    expect(markup).toContain('rows="5"');
    expect(markup).toContain('maxLength="2000"');
    expect(markup).toContain("At least 10 characters.");
    expect(markup).toContain('type="email"');
    expect(markup).toContain('name="reporter_email"');
    expect(markup).toContain("Your email (optional)");
    expect(markup).toContain("Send report");
    expect(markup).toContain('href="/hello"');
    expect(markup).not.toContain('aria-invalid="true"');
    expect(markup).not.toContain("text-destructive");
    expect(markup).toContain("min-h-[39.25rem]");
  });

  it("falls back to the slug in the intro when the page has no name", () => {
    const markup = renderReport({ pageName: null });

    expect(markup).toContain("/hello");
    expect(markup).not.toContain("()");
  });

  it("renders the French copy with non-breaking spaces on punctuation", () => {
    const markup = renderReport({ locale: "fr" });

    expect(markup).toContain("Signaler cette page");
    expect(markup).toContain("Qu&#x27;est-ce qui ne va pas\u00a0?");
    expect(markup).toContain("Envoyer le signalement");
    expect(markup).toContain("Retour à la page");
  });

  it("shows localized inline errors bound to invalid fields without leaking server copy", () => {
    mockState.errors = {
      reason: "The reason field is required.",
      details: "The details field must be at least 10 characters.",
      reporter_email: "The reporter email field must be a valid email address.",
    };
    const markup = renderReport({ locale: "fr" });

    expect(markup.match(/aria-invalid="true"/g) ?? []).toHaveLength(3);
    expect(markup).toContain('aria-describedby="report-reason-error"');
    expect(markup).toContain(
      'aria-describedby="report-details-error report-details-hint"',
    );
    expect(markup).toContain(
      'aria-describedby="report-email-error report-email-hint"',
    );
    expect(markup).toContain("Choisissez un motif pour votre signalement.");
    expect(markup).toContain(
      "Décrivez le problème en 10 à 2\u00a0000 caractères.",
    );
    expect(markup).toContain("Saisissez une adresse e-mail valide.");
    expect(markup).toContain("text-destructive");
    expect(markup).not.toContain("field is required");
    expect(markup).not.toContain("must be at least 10 characters");
  });

  it("renders a pending submit state", () => {
    mockState.processing = true;
    const markup = renderReport();

    expect(markup).toContain("Sending…");
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toMatch(/<button[^>]*disabled[^>]*>/);
    expect(markup).toMatch(/<select[^>]*disabled[^>]*>/);
  });

  it("renders the confirmation state with a check icon and a link back home", () => {
    const markup = renderReport({ locale: "fr", sent: true });

    expect(markup).toContain("Signalement reçu");
    expect(markup).toContain("Merci.");
    expect(markup).toContain('href="/"');
    expect(markup).toContain("Retour à l&#x27;accueil");
    expect(markup).toContain("min-h-[39.25rem]");
    expect(markup).toContain("<svg");
    expect(markup).not.toContain("<form");
    expect(markup).not.toContain('name="reason"');
  });
});
