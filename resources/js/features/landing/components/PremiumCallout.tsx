"use client";

import { useTranslation } from "react-i18next";

import { LandingButton, LandingEyebrow, LandingTape } from "./chrome";

export default function PremiumCallout() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="landing-premium-title"
      className="landing-section landing-premium-callout"
      data-landing-premium="true"
    >
      <div className="landing-shell">
        <div className="landing-premium-card">
          <LandingTape className="landing-premium-tape" />
          <div className="landing-premium-copy">
            <LandingEyebrow>{t("landing.premium")}</LandingEyebrow>
            <h2 className="landing-premium-title" id="landing-premium-title">
              {t("landing.premiumCallout.title")}
            </h2>
            <p className="landing-premium-desc">
              {t("landing.premiumCallout.description")}
            </p>
          </div>
          <LandingButton arrow href="/premium">
            {t("landing.premiumCallout.cta")}
          </LandingButton>
        </div>
      </div>
    </section>
  );
}
