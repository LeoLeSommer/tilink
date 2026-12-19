"use client";

import { useTranslation } from "react-i18next";

import { LandingSectionHeading, LandingSticker, LandingTape } from "./chrome";

const STEPS = ["address", "compose", "share"] as const;

export default function StepsSection() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="landing-steps-title"
      className="landing-section landing-steps"
      data-landing-steps="true"
    >
      <div className="landing-shell">
        <LandingSectionHeading
          id="landing-steps-title"
          title={t("landing.steps.title")}
        />
        <ol className="landing-steps-list">
          {STEPS.map((step, index) => (
            <li
              className={`landing-step landing-step-${step}`}
              data-landing-step={step}
              key={step}
            >
              <LandingTape className="landing-step-tape" />
              <LandingSticker className="landing-step-number">
                {index + 1}
              </LandingSticker>
              <h3 className="landing-step-title">
                {t(`landing.steps.${step}.title`)}
              </h3>
              <p className="landing-step-desc">
                {t(`landing.steps.${step}.description`)}
              </p>
              {index < STEPS.length - 1 ? (
                <svg
                  aria-hidden="true"
                  className="landing-step-arrow"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  viewBox="0 0 64 32"
                >
                  <path d="M3 22c13-13 33-15 50-6" />
                  <path d="m43 9 11 7-12 5" />
                </svg>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
