"use client";

import { useTranslation } from "react-i18next";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import { CheckIcon, LandingButton, LandingScript } from "./chrome";
import PageBoard from "./PageBoard";

export default function LandingHero({
  dashboardHref,
  scrolled,
}: {
  dashboardHref: string | null;
  scrolled: boolean;
}) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);

  return (
    <section
      aria-labelledby="landing-hero-title"
      className="landing-hero"
      data-landing-hero="true"
    >
      <div className="landing-shell landing-hero-inner">
        <h1 className="landing-hero-title" id="landing-hero-title">
          <span className="landing-hero-line">
            <span className="landing-hero-line-inner">
              {t("landing.hero.line1")}
            </span>
          </span>
          <span className="landing-hero-line landing-hero-line-script">
            <span className="landing-hero-line-inner">
              <LandingScript>{t("landing.hero.line2")}</LandingScript>
            </span>
          </span>
        </h1>

        <div className="landing-hero-below">
          <div className="landing-hero-copy">
            <p className="landing-hero-lede">{t("landing.hero.lede")}</p>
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
          </div>

          <div aria-hidden="true" className="landing-hero-visual">
            <div className="landing-hero-frame-wrap">
              <div
                className="landing-frame landing-hero-frame"
                data-landing-anchor="hero"
              >
                <div className="landing-board-frame landing-hero-board">
                  <PageBoard tone="wire" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p
        className="landing-hero-scroll"
        data-hidden={scrolled ? "true" : undefined}
      >
        <span>{t("landing.hero.scroll")}</span>
        <span aria-hidden="true" className="landing-hero-scroll-icon">
          <svg fill="none" viewBox="0 0 16 8">
            <path d="M1.5 1.5 8 6.5l6.5-5" />
          </svg>
          <svg fill="none" viewBox="0 0 16 8">
            <path d="M1.5 1.5 8 6.5l6.5-5" />
          </svg>
        </span>
      </p>
    </section>
  );
}
