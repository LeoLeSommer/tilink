"use client";

import { useTranslation } from "react-i18next";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import { CheckIcon, LandingButton, LandingScript } from "./chrome";
import PageBoard from "./PageBoard";

const CURSOR_PATH = "M1 1 1 13.4 4.5 10.2 7.1 15.8 9.3 14.7 6.7 9.3 11.5 9.1Z";

export default function LandingHero({
  dashboardHref,
}: {
  dashboardHref: string | null;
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
            <p className="landing-hero-scroll">
              <span aria-hidden="true" className="landing-hero-scroll-dot" />
              {t("landing.hero.scroll")}
            </p>
          </div>

          <div aria-hidden="true" className="landing-hero-visual">
            <div className="landing-frame landing-hero-frame">
              <span className="landing-frame-tag">
                {t("landing.hero.live")}
              </span>
              <div className="landing-board-frame landing-hero-board">
                <PageBoard tone="wire" />
              </div>
              <span className="landing-hero-cursor">
                <svg fill="currentColor" viewBox="0 0 16 16">
                  <path d={CURSOR_PATH} />
                </svg>
                <span>{t("landing.hero.drag")}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
