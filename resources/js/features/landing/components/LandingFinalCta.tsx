"use client";

import { Link } from "@inertiajs/react";
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import { CheckIcon, LandingButton, LandingScript } from "./chrome";

export default function LandingFinalCta({
  dashboardHref,
}: {
  dashboardHref: string | null;
}) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);

  return (
    <section
      aria-labelledby="landing-final-title"
      className="landing-final"
      data-landing-final="true"
    >
      <div className="landing-shell landing-final-inner">
        <h2 className="landing-final-title" id="landing-final-title">
          <span>{t("landing.final.titleLine1")}</span>
          <span className="landing-final-title-script">
            <LandingScript>{t("landing.final.titleLine2")}</LandingScript>
          </span>
        </h2>
        <p className="landing-final-lede">{t("landing.final.lede")}</p>
        <div className="landing-cta-row">
          <LandingButton arrow href={cta.href}>
            {t(cta.labelKey)}
          </LandingButton>
          {dashboardHref === null ? (
            <LandingButton href={GUEST_SIGN_IN_HREF} variant="ghost">
              {t("landing.cta.signIn")}
            </LandingButton>
          ) : null}
        </div>
        <p className="landing-micro">
          <CheckIcon className="landing-micro-check" />
          {t("landing.hero.micro")}
        </p>
        <Link
          className="landing-btn landing-btn-ghost landing-final-premium"
          href="/premium"
        >
          <Sparkles aria-hidden="true" className="landing-premium-icon" />
          {t("landing.final.premium")}
        </Link>
      </div>
    </section>
  );
}
