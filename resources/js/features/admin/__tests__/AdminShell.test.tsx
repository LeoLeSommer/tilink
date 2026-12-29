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

import AdminShell, {
  type AdminTab,
} from "@/features/admin/components/AdminShell";
import type { SupportedLanguage } from "@/i18n";

function render(locale: SupportedLanguage, activeTab?: AdminTab): string {
  return renderToStaticMarkup(
    <AdminShell activeTab={activeTab} locale={locale}>
      <p>Dashboard body</p>
    </AdminShell>,
  );
}

describe("AdminShell", () => {
  it.each(["fr", "en"] as const)(
    "renders the Admin heading, active Funnel tab by default and back link in %s",
    (locale) => {
      const markup = render(locale);

      expect(markup).toContain('href="/"');
      expect(markup).toContain('href="/admin/funnel"');
      expect(markup).toContain('href="/admin/reports"');
      expect(markup).toContain('aria-current="page"');
      expect(markup).toContain(">Admin</h1>");
      expect(markup).toContain(">Funnel</a>");
      expect(markup).toContain("Dashboard body");
      expect(markup).toContain("max-w-[960px]");

      if (locale === "fr") {
        expect(markup).toContain("Retour à l’accueil");
        expect(markup).toContain(">Signalements</a>");
      } else {
        expect(markup).toContain("Back to home");
        expect(markup).toContain(">Reports</a>");
      }
    },
  );

  it("marks the Signalements tab as the active page on the reports queue", () => {
    const markup = render("fr", "reports");
    const reportsAnchor =
      markup.match(/<a[^>]*href="\/admin\/reports"[^>]*>/)?.[0] ?? "";
    const funnelAnchor =
      markup.match(/<a[^>]*href="\/admin\/funnel"[^>]*>/)?.[0] ?? "";

    expect(reportsAnchor).toContain('aria-current="page"');
    expect(reportsAnchor).toContain("font-semibold");
    expect(funnelAnchor).not.toContain("aria-current");
  });

  it("keeps tab and back link hit areas at least 32px tall with visible active styling", () => {
    const markup = render("en");
    const backAnchor = markup.match(/<a[^>]*href="\/"[^>]*>/)?.[0] ?? "";
    const tabAnchor =
      markup.match(/<a[^>]*href="\/admin\/funnel"[^>]*>/)?.[0] ?? "";

    expect(backAnchor).toContain("h-9");
    expect(tabAnchor).toContain("min-h-9");
    expect(tabAnchor).toContain("font-semibold");
    expect(tabAnchor).toContain("underline");
  });
});
