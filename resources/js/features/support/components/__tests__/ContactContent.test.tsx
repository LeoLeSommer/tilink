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

import ContactContent from "@/features/support/components/ContactContent";
import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";

function render(
  supportEmail: string,
  locale: SupportedLanguage = "fr",
): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <ContactContent supportEmail={supportEmail} />
    </I18nProvider>,
  );
}

function decode(markup: string): string {
  return markup
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

describe("ContactContent", () => {
  it("renders the support email as a primary mailto button with reply time in French", () => {
    const markup = render("aide@example.com", "fr");
    const text = decode(markup);

    expect(text).toContain('href="mailto:aide@example.com"');
    expect(text).toContain("aide@example.com");
    expect(text).toContain('href="/"');
    expect(text).toContain('href="/faq"');
    expect(text).toContain("Contact");
    expect(text).toContain("Nous répondons sous deux jours ouvrés.");
    expect(text).toContain("Retour à l'accueil");
    expect(markup).toContain("bg-primary");
    expect(markup).toContain("h-11");
    expect(markup).toContain("focus-visible:ring-3");
    expect(markup.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(markup).not.toContain("<form");
  });

  it("renders the English copy when locale is en", () => {
    const text = decode(render("support@example.com", "en"));

    expect(text).toContain("Email the support team");
    expect(text).toContain("We reply within two working days.");
    expect(text).toContain("Read the FAQ");
    expect(text).toContain("support@example.com");
  });

  it("renders the literal [SUPPORT_EMAIL] placeholder when support is unset", () => {
    const markup = render("[SUPPORT_EMAIL]", "fr");
    const text = decode(markup);

    expect(text).toContain('href="mailto:[SUPPORT_EMAIL]"');
    expect(text).toContain("[SUPPORT_EMAIL]");
    expect(text).not.toContain("{{");
  });
});
