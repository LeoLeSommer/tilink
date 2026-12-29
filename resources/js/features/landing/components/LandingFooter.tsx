"use client";

import { Link } from "@inertiajs/react";
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { LEGAL_LINKS } from "@/shared/constants/legalLinks";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import { LandingButton } from "./chrome";

export default function LandingFooter({
  dashboardHref,
}: {
  dashboardHref: string | null;
}) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);

  return (
    <footer className="landing-footer" data-landing-footer="true">
      <div className="landing-shell landing-footer-inner">
        <div className="landing-footer-brand">
          <span className="landing-footer-mark">{t("landing.title")}</span>
          <p className="landing-footer-tagline">{t("landing.tagline")}</p>
        </div>
        <div className="landing-footer-cta">
          <LandingButton arrow compact href={cta.href}>
            {t(cta.labelKey)}
          </LandingButton>
          {dashboardHref === null ? (
            <LandingButton compact href={GUEST_SIGN_IN_HREF} variant="ghost">
              {t("landing.cta.signIn")}
            </LandingButton>
          ) : null}
          <Link className="landing-footer-premium" href="/premium">
            <Sparkles aria-hidden="true" className="landing-premium-icon" />
            {t("landing.footer.premium")}
          </Link>
        </div>
      </div>
      <nav
        aria-label={t("legal.links.label")}
        className="landing-shell landing-footer-legal"
      >
        {LEGAL_LINKS.map((link) => (
          <Link
            className="landing-footer-legal-link"
            href={link.href}
            key={link.href}
          >
            {t(link.labelKey)}
          </Link>
        ))}
        <Link className="landing-footer-legal-link" href="/faq">
          {t("support.links.faq")}
        </Link>
        <Link className="landing-footer-legal-link" href="/contact">
          {t("support.links.contact")}
        </Link>
      </nav>
    </footer>
  );
}
