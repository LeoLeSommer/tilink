"use client";

import { Link } from "@inertiajs/react";
import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import { useThemePlayground } from "@/features/theme-playground";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import {
  FILM_CHAPTERS,
  FILM_WIDGET_IDS,
  chapterProgress,
  placedWidgets,
  resolveFilmStep,
  type FilmBlock,
  type FilmStep,
  type FilmWidgetId,
} from "../helpers/film";
import type { ShowcasePage } from "../types";
import {
  CheckIcon,
  LandingButton,
  LandingDoodle,
  LandingScript,
} from "./chrome";
import FilmGrid from "./FilmGrid";
import LandingFooter from "./LandingFooter";
import PreviewMockPage from "./PreviewMockPage";
import ThemePreview from "./ThemePreview";

export type { ShowcasePage } from "../types";

export type LandingContentProps = {
  dashboardHref: string | null;
  hasPage: boolean;
  showcase: ShowcasePage[];
};

const FILM_STYLE = {
  "--film-grid-progress": 0,
  "--film-arrange-progress": 0,
  "--film-themes-progress": 0,
} as CSSProperties;

export default function LandingContent({ dashboardHref }: LandingContentProps) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);
  const { state, resolved } = useThemePlayground();
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState<FilmStep>("hero");
  const [compactCta, setCompactCta] = useState(false);
  const [placed, setPlaced] = useState<FilmWidgetId[]>(() => [
    ...FILM_WIDGET_IDS,
  ]);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;

      let gridProgress = 0;
      const blocks: FilmBlock[] = [];
      const hero = root.querySelector<HTMLElement>(".landing-hero");

      if (hero) {
        const rect = hero.getBoundingClientRect();

        blocks.push({
          step: "hero",
          top: rect.top,
          bottom: rect.bottom,
        });
      }

      for (const chapter of FILM_CHAPTERS) {
        const element = root.querySelector<HTMLElement>(
          `[data-film-step="${chapter}"]`,
        );

        if (!element) {
          continue;
        }

        const rect = element.getBoundingClientRect();
        const progress = chapterProgress(rect.top, rect.height);

        if (chapter === "grid") {
          gridProgress = progress;
        }

        blocks.push({ step: chapter, top: rect.top, bottom: rect.bottom });
        root.style.setProperty(
          `--film-${chapter}-progress`,
          progress.toFixed(4),
        );
      }

      setActiveStep(resolveFilmStep(blocks, window.innerHeight));
      setCompactCta(hero ? hero.getBoundingClientRect().bottom <= 0 : false);
      setPlaced((previous) => {
        const next = placedWidgets(gridProgress);

        return previous.length === next.length ? previous : next;
      });
    };

    const requestUpdate = () => {
      if (frame !== 0) {
        return;
      }

      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }

      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, []);

  return (
    <div className="landing-root">
      <main className="landing-main">
        <div
          className="landing-film"
          data-active-step={activeStep}
          data-compact-cta={compactCta ? "true" : undefined}
          data-landing-film="true"
          ref={rootRef}
          style={FILM_STYLE}
        >
          <div className="landing-film-copy">
            <section
              aria-labelledby="landing-hero-title"
              className="landing-hero"
            >
              <div className="landing-topbar">
                <Link className="landing-premium-link" href="/premium">
                  <Sparkles
                    aria-hidden="true"
                    className="landing-premium-icon"
                  />
                  {t("landing.premium")}
                </Link>
              </div>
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
              </div>
            </section>

            {FILM_CHAPTERS.map((step) => (
              <section
                aria-labelledby={`landing-film-${step}-title`}
                className="landing-film-chapter"
                data-film-step={step}
                key={step}
              >
                <h2
                  className="landing-film-title"
                  id={`landing-film-${step}-title`}
                >
                  {t(`landing.film.${step}.title`)}
                </h2>
                <p className="landing-film-body">
                  {t(`landing.film.${step}.body`)}
                </p>
              </section>
            ))}
          </div>

          <div className="landing-film-stage">
            <div className="landing-print">
              <div className="landing-page-shell">
                <ThemePreview
                  backgroundOnly={state.backgroundOnly}
                  colors={resolved.colors}
                  hue={resolved.resolvedTint.hue}
                  label={t("landing.hero.previewLabel")}
                  mode={resolved.resolvedMode}
                  themeId={state.themeId}
                  tintId={resolved.resolvedTint.tintId}
                >
                  <div className="landing-film-preview">
                    <div className="landing-film-preview-hero">
                      <PreviewMockPage backgroundOnly={state.backgroundOnly} />
                    </div>
                    <div className="landing-film-preview-canvas">
                      <FilmGrid placed={placed} />
                    </div>
                  </div>
                </ThemePreview>
              </div>
            </div>
          </div>
        </div>
      </main>

      {compactCta ? (
        <div className="landing-compact-cta" data-landing-compact-cta="true">
          <LandingButton arrow compact href={cta.href}>
            {t(cta.labelKey)}
          </LandingButton>
        </div>
      ) : null}

      <LandingFooter dashboardHref={dashboardHref} />
    </div>
  );
}
