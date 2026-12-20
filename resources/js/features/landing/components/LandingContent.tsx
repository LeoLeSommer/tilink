"use client";

import { Link } from "@inertiajs/react";
import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import {
  ThemeDock,
  useThemePlayground,
  type DemoThemeId,
} from "@/features/theme-playground";
import useReducedMotion from "@/shared/hooks/useReducedMotion";
import { type ThemeMode, type TintId } from "@/themes/themeTokens";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import { arrangeState, type ArrangeState } from "../helpers/arrange";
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
import {
  THEME_DOCK_INTERACTIVE_AT,
  themeDemoTheme,
} from "../helpers/themeDemo";
import type { ShowcasePage } from "../types";
import {
  CheckIcon,
  LandingButton,
  LandingDoodle,
  LandingScript,
} from "./chrome";
import FilmGrid from "./FilmGrid";
import LandingFinalCta from "./LandingFinalCta";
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

const ARRANGE_LABEL_KEYS: Record<FilmWidgetId, string> = {
  text: "landing.widgets.text",
  links: "landing.preview.linksLabel",
  image: "landing.preview.imageLabel",
  gallery: "landing.preview.galleryLabel",
  spotify: "landing.preview.musicSource",
};

/** Discrete slice of the arrange state; cursor coordinates update via CSS vars. */
function arrangeKey(state: ArrangeState): string {
  return [
    state.phase,
    state.move ?? "",
    state.order.join(","),
    state.dragged ?? "",
    state.targetSlot ?? "",
    state.cursor.visible ? "1" : "0",
    state.cursor.state,
    state.cursor.labelWidget ?? "",
  ].join("|");
}

export default function LandingContent({ dashboardHref }: LandingContentProps) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);
  const { state, resolved, actions } = useThemePlayground();
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState<FilmStep>("hero");
  const [compactCta, setCompactCta] = useState(false);
  const [placed, setPlaced] = useState<FilmWidgetId[]>(() => [
    ...FILM_WIDGET_IDS,
  ]);
  const [arrange, setArrange] = useState<ArrangeState>(() => arrangeState(0));
  const [userTouched, setUserTouched] = useState(false);
  const [themesInteractive, setThemesInteractive] = useState(false);
  const arrangeKeyRef = useRef(arrangeKey(arrange));
  const userTouchedRef = useRef(userTouched);
  const reducedMotionRef = useRef(reducedMotion);
  const stateRef = useRef(state);
  const actionsRef = useRef(actions);
  const themesInteractiveRef = useRef(themesInteractive);

  userTouchedRef.current = userTouched;
  reducedMotionRef.current = reducedMotion;
  stateRef.current = state;
  actionsRef.current = actions;
  themesInteractiveRef.current = themesInteractive;

  const touch = () => {
    userTouchedRef.current = true;
    setUserTouched(true);
  };

  const selectTheme = (themeId: DemoThemeId) => {
    touch();
    actions.selectTheme(themeId);
  };
  const selectTint = (tintId: TintId) => {
    touch();
    actions.selectTint(tintId);
  };
  const selectHue = (hue: number) => {
    touch();
    actions.selectHue(hue);
  };
  const selectMode = (mode: ThemeMode) => {
    touch();
    actions.selectMode(mode);
  };
  const toggleBackground = () => {
    touch();
    actions.toggleBackground();
  };

  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;

      let gridProgress = 0;
      let arrangeProgress = 0;
      let themesProgress = 0;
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

        if (chapter === "arrange") {
          arrangeProgress = progress;
        }

        if (chapter === "themes") {
          themesProgress = progress;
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

      const nextArrange = arrangeState(arrangeProgress);

      root.style.setProperty(
        "--film-cursor-x",
        nextArrange.cursor.x.toFixed(4),
      );
      root.style.setProperty(
        "--film-cursor-y",
        nextArrange.cursor.y.toFixed(4),
      );

      const nextArrangeKey = arrangeKey(nextArrange);

      if (nextArrangeKey !== arrangeKeyRef.current) {
        arrangeKeyRef.current = nextArrangeKey;
        setArrange(nextArrange);
      }

      const demoTheme = themeDemoTheme(
        themesProgress,
        userTouchedRef.current || reducedMotionRef.current,
        stateRef.current.themeId,
      );

      if (demoTheme !== stateRef.current.themeId) {
        actionsRef.current.selectTheme(demoTheme);
        stateRef.current = { ...stateRef.current, themeId: demoTheme };
      }

      const nextInteractive = themesProgress >= THEME_DOCK_INTERACTIVE_AT;

      if (nextInteractive !== themesInteractiveRef.current) {
        themesInteractiveRef.current = nextInteractive;
        setThemesInteractive(nextInteractive);
      }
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

  const dockInteractive =
    activeStep === "themes" &&
    (userTouched || reducedMotion || themesInteractive);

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
                      <FilmGrid
                        lifted={arrange.dragged}
                        placed={placed}
                        slots={arrange.slots}
                      />
                      <div
                        aria-hidden="true"
                        className="landing-film-arrange-layer"
                        data-film-arrange-layer="true"
                        data-film-arrange-phase={arrange.phase}
                      >
                        {arrange.targetSlot === null ? null : (
                          <div
                            aria-hidden="true"
                            className="landing-film-arrange-target"
                            data-film-slot={arrange.targetSlot}
                            data-film-target-slot={arrange.targetSlot}
                          />
                        )}
                        <div
                          aria-hidden="true"
                          className="landing-film-cursor"
                          data-film-cursor="true"
                          data-film-cursor-state={arrange.cursor.state}
                          data-film-cursor-visible={
                            arrange.cursor.visible ? "true" : "false"
                          }
                        >
                          <svg
                            aria-hidden="true"
                            className="landing-film-cursor-arrow"
                            viewBox="0 0 16 16"
                          >
                            <path d="M1 1 1 12.6 4.2 9.7 6.7 15 8.7 14 6.3 8.8 10.9 8.6Z" />
                          </svg>
                          <svg
                            aria-hidden="true"
                            className="landing-film-cursor-hand"
                            viewBox="0 0 16 16"
                          >
                            <path d="M5 8V4.6a.9.9 0 0 1 1.8 0V3.7a.9.9 0 0 1 1.8 0v.8a.9.9 0 0 1 1.8 0v.9a.9.9 0 0 1 1.8.1V9c0 2.5-1.5 4-3.9 4H8c-1.2 0-2.1-.5-2.8-1.5L3.4 9.2c-.4-.7.5-1.4 1.1-.9L5 8.9Z" />
                          </svg>
                          {arrange.cursor.labelWidget === null ? null : (
                            <span className="landing-film-cursor-label">
                              {t(
                                ARRANGE_LABEL_KEYS[arrange.cursor.labelWidget],
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </ThemePreview>
              </div>
            </div>

            <div
              className="landing-film-dock"
              data-film-dock="true"
              inert={!dockInteractive}
            >
              <ThemeDock
                activeTintId={resolved.resolvedTint.tintId}
                backgroundOnly={state.backgroundOnly}
                fixedMode={resolved.fixedMode}
                hue={resolved.resolvedTint.hue}
                onSelectHue={selectHue}
                onSelectMode={selectMode}
                onSelectTheme={selectTheme}
                onSelectTint={selectTint}
                onToggleBackground={toggleBackground}
                resolvedMode={resolved.resolvedMode}
                themeId={state.themeId}
                tintable={resolved.tintable}
              />
            </div>
          </div>
        </div>

        <LandingFinalCta dashboardHref={dashboardHref} />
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
