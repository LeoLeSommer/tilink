import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
}));

import PremiumContent, {
  type PremiumContentProps,
} from "@/features/premium/components/PremiumContent";
import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";

const periodEnd = "2026-12-31T12:00:00Z";

function renderPremium(
  props: Partial<PremiumContentProps> = {},
  locale: SupportedLanguage = "fr",
): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <PremiumContent
        account={null}
        locale={locale}
        premium={false}
        signedIn={false}
        {...props}
      />
    </I18nProvider>,
  );
}

function decoded(markup: string): string {
  return markup
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

function buttons(markup: string): string[] {
  return markup.match(/<button[^>]*>/g) ?? [];
}

function disabledButtons(markup: string): string[] {
  return buttons(markup).filter((tag) =>
    /\sdisabled(?=[\s>]|=)/.test(tag.replace(/\sclass="[^"]*"/, "")),
  );
}

function backLink(markup: string): string {
  return decoded(markup.match(/<a [^>]*aria-label="[^"]*"[^>]*>/)?.[0] ?? "");
}

describe("PremiumContent", () => {
  it("shows both offers, the trial and founder notes and disabled buttons to guests", () => {
    const markup = renderPremium();
    const text = decoded(markup);

    expect(text).toContain("6 €/mois");
    expect(text).toContain("54 €/an");
    expect(text).toContain("−25 %");
    expect(text).toContain("4,50 €/mois");
    expect(
      text.match(/14 jours d'essai gratuit, carte bancaire requise/g),
    ).toHaveLength(2);
    expect(text).toContain("50 artistes fondateurs");
    expect(text).toContain("FONDATEUR");
    expect(text).toContain("Essayer 14 jours — 6 €/mois");
    expect(text).toContain("Essayer 14 jours — 54 €/an");

    expect(buttons(markup)).toHaveLength(2);
    expect(disabledButtons(markup)).toHaveLength(2);

    expect(markup).toContain('href="/login"');
    expect(text).toContain("Connecte-toi pour continuer");

    expect(text).toContain("Tous les thèmes premium");
    expect(text).toContain("Fonds d'écran");
    expect(text).toContain("Vidéo uploadée");
    expect(text).toContain("Galerie jusqu'à 24 photos");
    expect(text).toContain("Playlist jusqu’à 20 morceaux");
    expect(text).toContain(
      "Débloque des thèmes exclusifs, des fonds d'écran, la vidéo, la playlist, une galerie plus grande et les statistiques de ton profil.",
    );
    expect(text).toContain("Statistiques (vues, clics, provenance, pays)");
    expect(text).toContain("Badge « Fait avec Tilink » retiré");
    expect(text).not.toContain("Gérer mon abonnement");
  });

  it("renders the English copy when the locale is en", () => {
    const markup = renderPremium({}, "en");
    const text = decoded(markup);

    expect(text).toContain("€6/month");
    expect(text).toContain("€54/year");
    expect(text).toContain("Start 14-day trial — €6/month");
    expect(text).toContain("14-day free trial, credit card required");
    expect(text).toContain("Unlock exclusive themes");
    expect(text).toContain("longer playlists");
    expect(text).toContain("Playlist up to 20 tracks");
    expect(text).toContain("FONDATEUR");
    expect(markup).toContain('href="/login"');
  });

  it("enables the offer buttons for signed-in free users", () => {
    const markup = renderPremium({ signedIn: true });

    expect(buttons(markup)).toHaveLength(2);
    expect(disabledButtons(markup)).toHaveLength(0);
    expect(markup).not.toContain('href="/login"');
  });

  it("shows the status card and the portal button instead of the offers when subscribed", () => {
    const markup = renderPremium({
      account: {
        status: "active",
        interval: "monthly",
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
      premium: true,
      signedIn: true,
    });
    const text = decoded(markup);

    expect(text).toContain("Premium actif");
    expect(text).toContain("Gérer mon abonnement");
    expect(buttons(markup)).toHaveLength(1);
    expect(disabledButtons(markup)).toHaveLength(0);
    expect(text).not.toContain("Essayer 14 jours");
    expect(text).not.toContain("6 €/mois");
    expect(text).not.toContain("FONDATEUR");
  });

  it("formats the trial and cancellation dates with the page locale", () => {
    const trialing = renderPremium({
      account: {
        status: "trialing",
        interval: "monthly",
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
      premium: true,
      signedIn: true,
    });
    expect(decoded(trialing)).toContain(
      "Essai gratuit jusqu'au 31 décembre 2026",
    );

    const ending = renderPremium({
      account: {
        status: "active",
        interval: "annual",
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: true,
      },
      premium: true,
      signedIn: true,
    });
    expect(decoded(ending)).toContain("Se termine le 31 décembre 2026");

    const english = renderPremium(
      {
        account: {
          status: "trialing",
          interval: "monthly",
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
        },
        premium: true,
        signedIn: true,
      },
      "en",
    );
    expect(decoded(english)).toContain("Free trial until December 31, 2026");
  });

  it("treats the shared premium flag as subscribed even without account details", () => {
    const markup = renderPremium({ premium: true, signedIn: true });
    const text = decoded(markup);

    expect(text).toContain("Premium actif");
    expect(text).toContain("Gérer mon abonnement");
    expect(text).not.toContain("Essayer 14 jours");
  });

  it("links guests back to the home page in both locales", () => {
    const french = renderPremium();
    const fr = backLink(french);

    expect(fr).toContain('href="/"');
    expect(fr).toContain('aria-label="Retour à l\'accueil"');
    expect(fr).toContain("size-11");
    expect(fr).toContain("rounded-full");
    expect(decoded(french)).toContain(
      '<span class="sr-only">Retour à l\'accueil</span>',
    );
    expect(french).toContain("lucide-arrow-left");

    const english = renderPremium({}, "en");
    expect(backLink(english)).toContain('href="/"');
    expect(decoded(backLink(english))).toContain('aria-label="Back to home"');
  });

  it("links signed-in owners back to their page in both locales", () => {
    const french = renderPremium({ signedIn: true, dashboardHref: "/lea" });
    expect(decoded(backLink(french))).toContain('href="/lea"');
    expect(decoded(backLink(french))).toContain(
      'aria-label="Retour à ma page"',
    );
    expect(decoded(french)).toContain(
      '<span class="sr-only">Retour à ma page</span>',
    );

    const english = renderPremium(
      { signedIn: true, dashboardHref: "/lea" },
      "en",
    );
    expect(decoded(backLink(english))).toContain('href="/lea"');
    expect(decoded(backLink(english))).toContain(
      'aria-label="Back to my page"',
    );
  });

  it("links signed-in owners without a page to onboarding", () => {
    const markup = renderPremium({
      signedIn: true,
      dashboardHref: "/onboarding/slug",
    });

    expect(decoded(backLink(markup))).toContain('href="/onboarding/slug"');
    expect(decoded(backLink(markup))).toContain(
      'aria-label="Retour à ma page"',
    );
  });
});
