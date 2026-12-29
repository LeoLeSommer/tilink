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

import AdminShell from "@/features/admin/components/AdminShell";
import type { SupportedLanguage } from "@/i18n";

function render(locale: SupportedLanguage): string {
  return renderToStaticMarkup(
    <AdminShell locale={locale}>
      <p>Dashboard body</p>
    </AdminShell>,
  );
}

describe("AdminShell", () => {
  it.each(["fr", "en"] as const)(
    "renders the Admin heading, active Funnel tab and back link in %s",
    (locale) => {
      const markup = render(locale);

      expect(markup).toContain('href="/"');
      expect(markup).toContain('href="/admin/funnel"');
      expect(markup).toContain('aria-current="page"');
      expect(markup).toContain(">Admin</h1>");
      expect(markup).toContain(">Funnel</a>");
      expect(markup).toContain("Dashboard body");
      expect(markup).toContain("max-w-[960px]");

      if (locale === "fr") {
        expect(markup).toContain("Retour à l’accueil");
      } else {
        expect(markup).toContain("Back to home");
      }
    },
  );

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
