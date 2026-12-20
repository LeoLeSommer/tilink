"use client";

import { Link } from "@inertiajs/react";
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import { CheckIcon, LandingButton } from "./chrome";

export default function LandingFinalCta({
  dashboardHref,
}: {
  dashboardHref: string | null;
}) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);

  return (
    <section
      aria-labelledby="landing-film-final-title"
      className="landing-film-final"
      data-landing-film-final="true"
    >
      <div className="landing-shell landing-film-final-inner">
        <h2 className="landing-film-final-title" id="landing-film-final-title">
          {t("landing.film.final.title")}
        </h2>
        <p className="landing-film-final-lede">
          {t("landing.film.final.lede")}
        </p>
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
        <Link className="landing-film-final-premium" href="/premium">
          <Sparkles aria-hidden="true" className="landing-premium-icon" />
          {t("landing.film.final.premium")}
        </Link>
      </div>
    </section>
  );
}
