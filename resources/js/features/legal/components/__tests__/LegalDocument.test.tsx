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

import LegalDocument from "@/features/legal/components/LegalDocument";
import type { LegalDocumentKey, LegalIdentity } from "@/features/legal/types";
import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";

const identity: LegalIdentity = {
  name: "Alice Martin",
  siret: "123 456 789 00012",
  address: "1 rue de l'Exemple, 75000 Paris",
  email: "legal@example.com",
  phone: "+33 6 12 34 56 78",
  hostName: "Example Host",
  hostAddress: "2 rue du Serveur, 69000 Lyon",
  hostPhone: "09 72 64 68 01",
};

const placeholders: LegalIdentity = {
  name: "[LEGAL_NAME]",
  siret: "[LEGAL_SIRET]",
  address: "[LEGAL_ADDRESS]",
  email: "[LEGAL_EMAIL]",
  phone: "[LEGAL_PHONE]",
  hostName: "[HOST_NAME]",
  hostAddress: "[HOST_ADDRESS]",
  hostPhone: "[HOST_PHONE]",
};

function render(
  document: LegalDocumentKey,
  legal: LegalIdentity = identity,
  locale: SupportedLanguage = "fr",
): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <LegalDocument document={document} legal={legal} />
    </I18nProvider>,
  );
}

function decode(markup: string): string {
  return markup
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

describe("LegalDocument", () => {
  it("renders the notice with its headings, back link and interpolated identity", () => {
    const markup = render("notice");
    const text = decode(markup);

    expect(markup).toContain('href="/"');
    expect(text).toContain('aria-label="Retour à l\'accueil"');
    expect(text).toContain('<span class="sr-only">Retour à l\'accueil</span>');
    expect(markup.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(text).toContain("Mentions légales");
    expect(text).toContain(
      "Cette page est disponible en français et en anglais",
    );
    expect(text).toContain("Éditeur du site");
    expect(text).toContain("Directeur de la publication");
    expect(text).toContain("Hébergement");
    expect(text).toContain("Alice Martin");
    expect(text).toContain("entrepreneur individuel (EI)");
    expect(text).toContain("123 456 789 00012");
    expect(text).toContain("1 rue de l'Exemple, 75000 Paris");
    expect(text).toContain("legal@example.com");
    expect(text).toContain("+33 6 12 34 56 78");
    expect(text).toContain("Example Host");
    expect(text).toContain("2 rue du Serveur, 69000 Lyon");
    expect(text).toContain("09 72 64 68 01");
    expect(text).not.toContain("{{");
  });

  it("renders the bracketed placeholders when the identity is unset", () => {
    const text = decode(render("notice", placeholders, "en"));

    expect(text).toContain("Legal notice");
    expect(text).toContain("[LEGAL_NAME]");
    expect(text).toContain("[LEGAL_SIRET]");
    expect(text).toContain("[LEGAL_ADDRESS]");
    expect(text).toContain("[LEGAL_EMAIL]");
    expect(text).toContain("[LEGAL_PHONE]");
    expect(text).toContain("[HOST_NAME]");
    expect(text).toContain("[HOST_ADDRESS]");
    expect(text).toContain("[HOST_PHONE]");
    expect(text).not.toContain("{{");
  });

  it("renders the terms with the withdrawal and VAT clauses in French", () => {
    const text = decode(render("terms"));

    expect(text).toContain("Conditions générales d'utilisation et de vente");
    expect(text).toContain("Droit de rétractation");
    expect(text).toContain("L. 221-18");
    expect(text).toContain("L. 221-28, 13°");
    expect(text).toContain("R. 221-1");
    expect(text).toContain("Garanties légales");
    expect(text).toContain("L. 224-25-12");
    expect(text).toContain("15 ans");
    expect(text).toContain("293 B du CGI");
    expect(text).toContain("14 jours");
    expect(text).toContain("legal@example.com");
    expect(text).not.toContain("Politique de confidentialité");
  });

  it("renders the privacy policy with retention and rights in English", () => {
    const text = decode(render("privacy", identity, "en"));

    expect(text).toContain("Privacy policy");
    expect(text).toContain("Data controller");
    expect(text).toContain("Audience measurement");
    expect(text).toContain("365 days");
    expect(text).toContain("CNIL");
    expect(text).toContain("portability");
    expect(text).toContain("Google");
    expect(text).toContain("localStorage");
    expect(text).toContain("tilink:base-mode");
    expect(text).toContain("tilink.device-preview");
    expect(text).toContain("Alice Martin");
    expect(text).toContain("legal@example.com");
    expect(text).not.toContain("Terms of use and sale");
  });
});
