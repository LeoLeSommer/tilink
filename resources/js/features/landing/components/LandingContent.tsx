"use client";

import { Link } from "@inertiajs/react";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { isTintHue, type ThemeMode, type TintId } from "@/themes/themeTokens";

import {
  INITIAL_DEMO_STATE,
  resolveDemoState,
  type DemoThemeId,
} from "../helpers/demoThemes";
import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import type { ShowcasePage } from "../types";
import {
  CheckIcon,
  LandingButton,
  LandingDoodle,
  LandingScript,
  LandingSticker,
  LandingTape,
} from "./chrome";
import LandingFooter from "./LandingFooter";
import PremiumCallout from "./PremiumCallout";
import ShowcaseSection from "./ShowcaseSection";
import StepsSection from "./StepsSection";
import ThemeDock from "./ThemeDock";
import ThemePreview from "./ThemePreview";
import WidgetPlayground from "./WidgetPlayground";
import WidgetShelf from "./WidgetShelf";
import WidgetShowcase from "./WidgetShowcase";

export type { ShowcasePage } from "../types";

export type LandingContentProps = {
  dashboardHref: string | null;
  hasPage: boolean;
  showcase: ShowcasePage[];
};

export default function LandingContent({
  dashboardHref,
  showcase,
}: LandingContentProps) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);
  const [demo, setDemo] = useState(INITIAL_DEMO_STATE);
  const resolved = resolveDemoState(demo);

  const selectTheme = (themeId: DemoThemeId) => {
    setDemo((current) => ({ ...current, themeId }));
  };

  const selectTint = (tintId: TintId) => {
    setDemo((current) => ({
      ...current,
      tintId,
      tintTouched: true,
      hue: null,
    }));
  };

  const selectHue = (hue: number) => {
    if (!isTintHue(hue)) {
      return;
    }

    setDemo((current) => ({ ...current, hue, tintTouched: true }));
  };

  const selectMode = (mode: ThemeMode) => {
    setDemo((current) => ({ ...current, mode }));
  };

  const toggleBackground = () => {
    setDemo((current) => ({
      ...current,
      backgroundOnly: !current.backgroundOnly,
    }));
  };

  return (
    <div className="landing-root">
      <main className="landing-main">
        <section aria-labelledby="landing-hero-title" className="landing-hero">
          <div className="landing-shell">
            <div className="landing-topbar">
              <Link className="landing-premium-link" href="/premium">
                <Sparkles aria-hidden="true" className="landing-premium-icon" />
                {t("landing.premium")}
              </Link>
            </div>
            <div className="landing-wrap">
              <div className="landing-copy">
                <h1 className="landing-display" id="landing-hero-title">
                  <span className="landing-display-line">
                    {t("landing.hero.titleLine1")}
                  </span>
                  <span className="landing-display-line">
                    {t("landing.hero.titleLine2")}
                  </span>
                  <span className="landing-display-line">
                    <LandingScript>
                      {t("landing.hero.titleScript")}
                    </LandingScript>
                  </span>
                </h1>
                <LandingDoodle />
                <p className="landing-lede">{t("landing.hero.lede")}</p>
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
                <WidgetShelf />
              </div>

              <div className="landing-stage">
                <div className="landing-print">
                  <LandingTape className="landing-tape-1" />
                  <LandingTape className="landing-tape-2" />
                  <div className="landing-page-shell">
                    <ThemePreview
                      backgroundOnly={demo.backgroundOnly}
                      colors={resolved.colors}
                      hue={resolved.resolvedTint.hue}
                      label={t("landing.hero.previewLabel")}
                      mode={resolved.resolvedMode}
                      themeId={demo.themeId}
                      tintId={resolved.resolvedTint.tintId}
                    />
                  </div>
                  <LandingSticker check className="landing-sticker-real">
                    {t("landing.hero.stickerReal")}
                  </LandingSticker>
                  <LandingSticker className="landing-sticker-moods">
                    {t("landing.hero.stickerMoods")}
                  </LandingSticker>
                </div>
                <ThemeDock
                  activeTintId={resolved.resolvedTint.tintId}
                  backgroundOnly={demo.backgroundOnly}
                  fixedMode={resolved.fixedMode}
                  hue={resolved.resolvedTint.hue}
                  onSelectHue={selectHue}
                  onSelectMode={selectMode}
                  onSelectTheme={selectTheme}
                  onSelectTint={selectTint}
                  onToggleBackground={toggleBackground}
                  resolvedMode={resolved.resolvedMode}
                  themeId={demo.themeId}
                  tintable={resolved.tintable}
                />
              </div>
            </div>
          </div>
        </section>

        <WidgetPlayground dashboardHref={dashboardHref} />
        <WidgetShowcase />
        <ShowcaseSection showcase={showcase} />
        <StepsSection />
        <PremiumCallout />
      </main>
      <LandingFooter dashboardHref={dashboardHref} />
    </div>
  );
}
