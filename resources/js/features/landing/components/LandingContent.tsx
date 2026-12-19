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
import ThemeDock from "./ThemeDock";
import ThemePreview from "./ThemePreview";
import WidgetShelf, { CheckIcon } from "./WidgetShelf";

export type ShowcasePage = {
  slug: string;
  name: string;
  description: string;
};

export type LandingContentProps = {
  dashboardHref: string | null;
  hasPage: boolean;
  showcase: ShowcasePage[];
};

export default function LandingContent({ dashboardHref }: LandingContentProps) {
  const { t } = useTranslation();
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
    <main className="landing-root">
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
                  <span className="landing-script">
                    {t("landing.hero.titleScript")}
                  </span>
                </span>
              </h1>
              <svg
                aria-hidden="true"
                className="landing-doodle"
                fill="none"
                viewBox="0 0 320 12"
              >
                <path
                  d="M3 8.5C48 3 96 3 142 6.2c46 3.2 92-2.4 132-1.2 18 .5 32 2 42 3.4"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2.4"
                />
                <path
                  d="M36 11c52-2.6 105-2.1 158-.4"
                  opacity=".45"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.4"
                />
              </svg>
              <p className="landing-lede">{t("landing.hero.lede")}</p>
              <div className="landing-cta-row">
                <Link
                  className="landing-btn landing-btn-primary"
                  href={dashboardHref ?? "/login"}
                >
                  {t(dashboardHref ? "landing.cta.mine" : "landing.cta.create")}
                  <svg
                    aria-hidden="true"
                    className="landing-btn-arrow"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                    viewBox="0 0 16 16"
                  >
                    <path d="M3 8h10M8.6 3.6 13 8l-4.4 4.4" />
                  </svg>
                </Link>
                {dashboardHref === null ? (
                  <Link className="landing-btn landing-btn-ghost" href="/login">
                    {t("landing.cta.signIn")}
                  </Link>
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
                <span
                  aria-hidden="true"
                  className="landing-tape landing-tape-1"
                />
                <span
                  aria-hidden="true"
                  className="landing-tape landing-tape-2"
                />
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
                <span className="landing-sticker landing-sticker-real">
                  <CheckIcon className="landing-sticker-check" />
                  {t("landing.hero.stickerReal")}
                </span>
                <span className="landing-sticker landing-sticker-moods">
                  {t("landing.hero.stickerMoods")}
                </span>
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
    </main>
  );
}
