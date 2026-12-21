"use client";

import { useEffect, useRef, useState } from "react";

import {
  useThemePlayground,
  type DemoThemeId,
} from "@/features/theme-playground";
import useReducedMotion from "@/shared/hooks/useReducedMotion";
import { preloadThemeUi } from "@/themes/themeUi";
import type { ThemeMode, TintId } from "@/themes/themeTokens";

import { arrangeState, type ArrangeState } from "../helpers/arrange";
import {
  COPY_THRESHOLDS,
  LANDING_SCENES,
  PAGE_WIDGET_IDS,
  clamp,
  placedWidgets,
  resolveActiveScene,
  revealStep,
  sceneProgress,
  type LandingScene,
  type LandingStep,
  type PageWidgetId,
  type SceneBlock,
} from "../helpers/timeline";
import {
  DEMO_CYCLE_THEME_IDS,
  THEME_DOCK_INTERACTIVE_AT,
  THEME_DOCK_VISIBLE_AT,
  themeDemoTheme,
} from "../helpers/themeDemo";
import LandingFinalCta from "./LandingFinalCta";
import LandingFooter from "./LandingFooter";
import LandingHero from "./LandingHero";
import LandingNav from "./LandingNav";
import SceneCompose from "./scenes/SceneCompose";
import ScenePlace from "./scenes/ScenePlace";
import SceneShare from "./scenes/SceneShare";
import SceneThemes from "./scenes/SceneThemes";

export type LandingContentProps = {
  dashboardHref: string | null;
  hasPage: boolean;
};

const INITIAL_COPY_STEPS: Record<LandingScene, number> = {
  place: 3,
  compose: 3,
  themes: 3,
  share: 3,
};

const SHARE_BEATS = [0.1, 0.34, 0.58] as const;

function arrangeDiscreteKey(state: ArrangeState): string {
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

function sameWidgets(
  previous: readonly PageWidgetId[],
  next: readonly PageWidgetId[],
): boolean {
  return (
    previous.length === next.length &&
    previous.every((widget, index) => widget === next[index])
  );
}

function sameSteps(
  previous: Record<LandingScene, number>,
  next: Record<LandingScene, number>,
): boolean {
  return LANDING_SCENES.every((scene) => previous[scene] === next[scene]);
}

export default function LandingContent({ dashboardHref }: LandingContentProps) {
  const { state, resolved, actions } = useThemePlayground();
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeScene, setActiveScene] = useState<LandingStep>("hero");
  const [motionReady, setMotionReady] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [placed, setPlaced] = useState<PageWidgetId[]>(() => [
    ...PAGE_WIDGET_IDS,
  ]);
  const [arrange, setArrange] = useState<ArrangeState>(() => arrangeState(1));
  const [copySteps, setCopySteps] =
    useState<Record<LandingScene, number>>(INITIAL_COPY_STEPS);
  const [sharePhase, setSharePhase] = useState(3);
  const [userTouched, setUserTouched] = useState(false);
  const [themesDockVisible, setThemesDockVisible] = useState(true);
  const [themesInteractive, setThemesInteractive] = useState(false);
  const arrangeKeyRef = useRef(arrangeDiscreteKey(arrangeState(1)));
  const userTouchedRef = useRef(userTouched);
  const reducedMotionRef = useRef(reducedMotion);
  const stateRef = useRef(state);
  const actionsRef = useRef(actions);
  const themesInteractiveRef = useRef(themesInteractive);
  const preloadedRef = useRef(false);

  userTouchedRef.current = userTouched;
  reducedMotionRef.current = reducedMotion;
  stateRef.current = state;
  actionsRef.current = actions;
  themesInteractiveRef.current = themesInteractive;

  const touch = () => {
    userTouchedRef.current = true;
    setUserTouched(true);
    setThemesDockVisible(true);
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

    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const isReduced = () => motionQuery?.matches ?? reducedMotionRef.current;
    let frame = 0;

    if (!isReduced()) {
      setMotionReady(true);
    }

    const update = () => {
      frame = 0;
      const viewportHeight = window.innerHeight;
      const reduced = isReduced();
      const blocks: SceneBlock[] = [];
      const nextCopySteps: Record<LandingScene, number> = {
        ...INITIAL_COPY_STEPS,
      };

      let placeProgress = 0;
      let composeProgress = 0;
      let themesProgress = 0;
      let shareProgress = 0;

      const hero = root.querySelector<HTMLElement>(".landing-hero");

      if (hero) {
        const rect = hero.getBoundingClientRect();
        const heroProgress = clamp(
          -rect.top / Math.max(viewportHeight, 1),
          0,
          1,
        );

        if (!reduced) {
          hero.style.setProperty("--hero-p", heroProgress.toFixed(4));
        }
      }

      for (const scene of LANDING_SCENES) {
        const wrapper = root.querySelector<HTMLElement>(
          `[data-landing-scene="${scene}"]`,
        );

        if (!wrapper) {
          continue;
        }

        const rect = wrapper.getBoundingClientRect();
        const stage = wrapper.querySelector<HTMLElement>(
          "[data-landing-stage]",
        );
        const progress = sceneProgress(rect.top, rect.height, viewportHeight);

        if (stage && !reduced) {
          stage.style.setProperty("--p", progress.toFixed(4));
        }

        if (scene === "themes" && !preloadedRef.current) {
          if (
            rect.top < viewportHeight * 1.5 &&
            rect.bottom > -viewportHeight
          ) {
            preloadedRef.current = true;
            for (const themeId of DEMO_CYCLE_THEME_IDS) {
              preloadThemeUi(themeId);
            }
          }
        }

        blocks.push({ scene, top: rect.top, bottom: rect.bottom });

        if (scene === "place") {
          placeProgress = progress;
        } else if (scene === "compose") {
          composeProgress = progress;
        } else if (scene === "themes") {
          themesProgress = progress;
        } else {
          shareProgress = progress;
        }
      }

      const nextActive = resolveActiveScene(blocks, viewportHeight);

      setActiveScene((previous) =>
        previous === nextActive ? previous : nextActive,
      );

      const nextNavScrolled = window.scrollY > 8;

      setNavScrolled((previous) =>
        previous === nextNavScrolled ? previous : nextNavScrolled,
      );

      if (reduced) {
        return;
      }

      for (const scene of LANDING_SCENES) {
        const progress =
          scene === "place"
            ? placeProgress
            : scene === "compose"
              ? composeProgress
              : scene === "themes"
                ? themesProgress
                : shareProgress;

        nextCopySteps[scene] = revealStep(progress, COPY_THRESHOLDS[scene]);
      }

      setCopySteps((previous) =>
        sameSteps(previous, nextCopySteps) ? previous : nextCopySteps,
      );

      const nextPlaced = placedWidgets(placeProgress);

      setPlaced((previous) =>
        sameWidgets(previous, nextPlaced) ? previous : nextPlaced,
      );

      const nextArrange = arrangeState(composeProgress);
      const composeStage = root.querySelector<HTMLElement>(
        '[data-landing-stage="compose"]',
      );

      if (composeStage) {
        composeStage.style.setProperty(
          "--cursor-x",
          nextArrange.cursor.x.toFixed(4),
        );
        composeStage.style.setProperty(
          "--cursor-y",
          nextArrange.cursor.y.toFixed(4),
        );
      }

      const nextArrangeKey = arrangeDiscreteKey(nextArrange);

      if (nextArrangeKey !== arrangeKeyRef.current) {
        arrangeKeyRef.current = nextArrangeKey;
        setArrange(nextArrange);
      }

      const nextSharePhase = revealStep(shareProgress, SHARE_BEATS);

      setSharePhase((previous) =>
        previous === nextSharePhase ? previous : nextSharePhase,
      );

      const demoTheme = themeDemoTheme(
        themesProgress,
        userTouchedRef.current,
        stateRef.current.themeId,
      );

      if (demoTheme !== stateRef.current.themeId) {
        actionsRef.current.selectTheme(demoTheme);
        stateRef.current = { ...stateRef.current, themeId: demoTheme };
      }

      const nextDockVisible =
        themesProgress >= THEME_DOCK_VISIBLE_AT || userTouchedRef.current;

      setThemesDockVisible((previous) =>
        previous === nextDockVisible ? previous : nextDockVisible,
      );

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
    motionQuery?.addEventListener("change", requestUpdate);

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }

      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      motionQuery?.removeEventListener("change", requestUpdate);
    };
  }, []);

  const dockInteractive =
    reducedMotion ||
    (activeScene === "themes" && (userTouched || themesInteractive));

  return (
    <div
      className="landing-root"
      data-motion={motionReady ? "ready" : undefined}
      ref={rootRef}
    >
      <LandingNav dashboardHref={dashboardHref} scrolled={navScrolled} />
      <main className="landing-main" id="landing-main">
        <LandingHero dashboardHref={dashboardHref} />
        <div
          className="landing-film"
          data-active-step={activeScene}
          data-landing-film="true"
        >
          <ScenePlace copyStep={copySteps.place} placed={placed} />
          <SceneCompose arrange={arrange} copyStep={copySteps.compose} />
          <SceneThemes
            backgroundOnly={state.backgroundOnly}
            copyStep={copySteps.themes}
            dockInteractive={dockInteractive}
            dockVisible={themesDockVisible}
            onSelectHue={selectHue}
            onSelectMode={selectMode}
            onSelectTheme={selectTheme}
            onSelectTint={selectTint}
            onToggleBackground={toggleBackground}
            resolved={resolved}
            themeId={state.themeId}
          />
          <SceneShare copyStep={copySteps.share} phase={sharePhase} />
        </div>
        <LandingFinalCta dashboardHref={dashboardHref} />
      </main>
      <LandingFooter dashboardHref={dashboardHref} />
    </div>
  );
}
