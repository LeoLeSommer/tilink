"use client";

import { useTranslation } from "react-i18next";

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
        </div>
      </div>
    </footer>
  );
}
