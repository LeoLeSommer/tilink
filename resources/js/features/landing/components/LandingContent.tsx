"use client";

import { useEffect, useRef, useState } from "react";

import {
  useThemePlayground,
  type DemoThemeId,
} from "@/features/theme-playground";
import useReducedMotion from "@/shared/hooks/useReducedMotion";
import { preloadThemeUi } from "@/themes/themeUi";
import type { ThemeMode, TintId } from "@/themes/themeTokens";

import {
  ARRANGE_INITIAL_SLOTS,
  arrangeState,
  type ArrangeState,
} from "../helpers/arrange";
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
  THEME_HINT_VISIBLE_AT,
  themeDemoTheme,
} from "../helpers/themeDemo";
import {
  TRAVELER_BASE_HEIGHT,
  TRAVELER_BASE_WIDTH,
  copyLeaving,
  heroHandoffProgress,
  isTravelerScene,
  resolveTravelerPlacement,
  type TravelerBox,
  type TravelerLook,
  type TravelerPlacement,
  type TravelerSceneInput,
} from "../helpers/traveler";
import LandingFinalCta from "./LandingFinalCta";
import LandingFooter from "./LandingFooter";
import LandingHero from "./LandingHero";
import LandingNav from "./LandingNav";
import { LandingPreviewProvider } from "./LandingPreviewContext";
import LandingTraveler from "./LandingTraveler";
import SceneCompose from "./scenes/SceneCompose";
import ScenePlace from "./scenes/ScenePlace";
import SceneShare from "./scenes/SceneShare";
import SceneThemes from "./scenes/SceneThemes";

export type LandingContentProps = {
  baseUrl: string;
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

type SceneMetric = {
  scene: LandingScene;
  wrapper: HTMLElement;
  wrapperTop: number;
  progress: number;
  liveBox: TravelerBox | null;
  pinnedBox: TravelerBox | null;
};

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

function rectBox(rect: DOMRect): TravelerBox {
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

export default function LandingContent({
  baseUrl,
  dashboardHref,
}: LandingContentProps) {
  const { state, resolved, actions } = useThemePlayground();
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const travelerRef = useRef<HTMLDivElement>(null);
  const requestUpdateRef = useRef<() => void>(() => {});
  const [activeScene, setActiveScene] = useState<LandingStep>("hero");
  const [motionReady, setMotionReady] = useState(false);
  const [travelerLook, setTravelerLook] = useState<TravelerLook>("hero");
  const [navScrolled, setNavScrolled] = useState(false);
  const [placed, setPlaced] = useState<PageWidgetId[]>(() => [
    ...PAGE_WIDGET_IDS,
  ]);
  const [arrange, setArrange] = useState<ArrangeState>(() => arrangeState(1));
  const [copySteps, setCopySteps] =
    useState<Record<LandingScene, number>>(INITIAL_COPY_STEPS);
  const [sharePhase, setSharePhase] = useState(3);
  const [userTouched, setUserTouched] = useState(false);
  const [themesHintVisible, setThemesHintVisible] = useState(true);
  const arrangeKeyRef = useRef(arrangeDiscreteKey(arrangeState(1)));
  const travelerLookRef = useRef<TravelerLook>("hero");
  const userTouchedRef = useRef(userTouched);
  const reducedMotionRef = useRef(reducedMotion);
  const stateRef = useRef(state);
  const actionsRef = useRef(actions);
  const preloadedRef = useRef(false);
  const motionActive = motionReady && !reducedMotion;

  userTouchedRef.current = userTouched;
  reducedMotionRef.current = reducedMotion;
  stateRef.current = state;
  actionsRef.current = actions;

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
    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const sync = () => setMotionReady(!(motionQuery?.matches ?? false));

    sync();
    motionQuery?.addEventListener("change", sync);

    return () => motionQuery?.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (motionActive) {
      requestUpdateRef.current();
    }
  }, [motionActive]);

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
      let heroProgress = 0;

      if (hero) {
        const rect = hero.getBoundingClientRect();

        heroProgress = clamp(-rect.top / Math.max(viewportHeight, 1), 0, 1);
      }

      const sceneReads: {
        scene: LandingScene;
        wrapper: HTMLElement;
        wrapperRect: DOMRect;
        stage: HTMLElement | null;
        stageRect: DOMRect | null;
        progress: number;
      }[] = [];

      for (const scene of LANDING_SCENES) {
        const wrapper = root.querySelector<HTMLElement>(
          `[data-landing-scene="${scene}"]`,
        );

        if (!wrapper) {
          continue;
        }

        const wrapperRect = wrapper.getBoundingClientRect();
        const stage = wrapper.querySelector<HTMLElement>(
          "[data-landing-stage]",
        );
        const stageRect = stage?.getBoundingClientRect() ?? null;
        const progress = sceneProgress(
          wrapperRect.top,
          wrapperRect.height,
          viewportHeight,
        );

        if (scene === "themes" && !preloadedRef.current) {
          if (
            wrapperRect.top < viewportHeight * 1.5 &&
            wrapperRect.bottom > -viewportHeight
          ) {
            preloadedRef.current = true;
            for (const themeId of DEMO_CYCLE_THEME_IDS) {
              preloadThemeUi(themeId);
            }
          }
        }

        blocks.push({
          scene,
          top: wrapperRect.top,
          bottom: wrapperRect.bottom,
        });
        sceneReads.push({
          scene,
          wrapper,
          wrapperRect,
          stage,
          stageRect,
          progress,
        });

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

      if (!reduced) {
        if (hero) {
          hero.style.setProperty("--hero-p", heroProgress.toFixed(4));
        }

        for (const read of sceneReads) {
          read.stage?.style.setProperty("--p", read.progress.toFixed(4));
        }
      }

      const heroAnchorRect =
        root
          .querySelector<HTMLElement>('[data-landing-anchor="hero"]')
          ?.getBoundingClientRect() ?? null;
      const sceneMetrics: SceneMetric[] = sceneReads.map((read) => {
        const anchorRect =
          read.wrapper
            .querySelector<HTMLElement>(`[data-landing-anchor="${read.scene}"]`)
            ?.getBoundingClientRect() ?? null;
        const liveBox = anchorRect ? rectBox(anchorRect) : null;
        const pinnedBox =
          anchorRect && read.stageRect
            ? {
                left: anchorRect.left - read.stageRect.left,
                top: anchorRect.top - read.stageRect.top,
                width: anchorRect.width,
                height: anchorRect.height,
              }
            : liveBox;

        return {
          scene: read.scene,
          wrapper: read.wrapper,
          wrapperTop: read.wrapperRect.top,
          progress: read.progress,
          liveBox,
          pinnedBox,
        };
      });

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
      const traveler = travelerRef.current;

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

      if (traveler) {
        traveler.style.setProperty(
          "--cursor-x",
          nextArrange.cursor.x.toFixed(4),
        );
        traveler.style.setProperty(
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

      const nextHintVisible =
        themesProgress >= THEME_HINT_VISIBLE_AT || userTouchedRef.current;

      setThemesHintVisible((previous) =>
        previous === nextHintVisible ? previous : nextHintVisible,
      );

      for (const metric of sceneMetrics) {
        const copyBlock = metric.wrapper.querySelector<HTMLElement>(
          ".landing-copy-block",
        );

        if (!copyBlock) {
          continue;
        }

        if (copyLeaving(metric.scene, metric.progress)) {
          copyBlock.dataset.copyLeaving = "true";
        } else {
          delete copyBlock.dataset.copyLeaving;
        }
      }

      let placement: TravelerPlacement | null = null;
      let heroHandoff = 0;

      if (heroAnchorRect) {
        const inputs: TravelerSceneInput[] = [];

        for (const metric of sceneMetrics) {
          if (
            !isTravelerScene(metric.scene) ||
            !metric.liveBox ||
            !metric.pinnedBox
          ) {
            continue;
          }

          inputs.push({
            scene: metric.scene,
            active: metric.wrapperTop <= 0,
            progress: metric.progress,
            liveBox: metric.liveBox,
            pinnedBox: metric.pinnedBox,
          });
        }

        const placeTop =
          sceneMetrics.find((metric) => metric.scene === "place")?.wrapperTop ??
          viewportHeight;

        heroHandoff = heroHandoffProgress(placeTop, viewportHeight);
        placement = resolveTravelerPlacement(
          rectBox(heroAnchorRect),
          heroHandoff,
          inputs,
        );
      }

      if (placement?.look === "hero" && heroHandoff > 0.002) {
        root.dataset.travelerHandoff = "true";
      } else {
        delete root.dataset.travelerHandoff;
      }

      if (placement) {
        if (placement.look !== travelerLookRef.current) {
          travelerLookRef.current = placement.look;
          setTravelerLook(placement.look);
        }

        if (traveler) {
          const scaleX = placement.box.width / TRAVELER_BASE_WIDTH;
          const scaleY = placement.box.height / TRAVELER_BASE_HEIGHT;
          const rotation =
            placement.look === "hero" ? -2.2 * (1 - heroHandoff) : 0;

          traveler.style.setProperty(
            "--traveler-rotate",
            `${rotation.toFixed(3)}deg`,
          );
          traveler.style.transform = `translate3d(${placement.box.left.toFixed(2)}px, ${placement.box.top.toFixed(2)}px, 0) scale(${scaleX.toFixed(5)}, ${scaleY.toFixed(5)})`;
          traveler.dataset.landingReady = "true";
        }
      }
    };

    const requestUpdate = () => {
      if (frame !== 0) {
        return;
      }

      frame = window.requestAnimationFrame(update);
    };

    requestUpdateRef.current = requestUpdate;
    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    motionQuery?.addEventListener("change", requestUpdate);

    return () => {
      requestUpdateRef.current = () => {};

      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }

      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      motionQuery?.removeEventListener("change", requestUpdate);
    };
  }, []);

  const dockInteractive = reducedMotion || activeScene === "themes";
  const travelerSlots =
    travelerLook === "place"
      ? ARRANGE_INITIAL_SLOTS
      : travelerLook === "compose"
        ? arrange.slots
        : undefined;

  return (
    <LandingPreviewProvider baseUrl={baseUrl}>
      <div
        className="landing-root"
        data-motion={motionActive ? "ready" : undefined}
        data-traveler-look={motionActive ? travelerLook : undefined}
        ref={rootRef}
      >
        <LandingNav dashboardHref={dashboardHref} scrolled={navScrolled} />
        <main
          className="landing-main outline-none"
          id="landing-main"
          tabIndex={-1}
        >
          <LandingHero dashboardHref={dashboardHref} scrolled={navScrolled} />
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
              hintVisible={themesHintVisible}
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
        {motionActive ? (
          <LandingTraveler
            arrange={arrange}
            backgroundOnly={state.backgroundOnly}
            lifted={arrange.dragged}
            look={travelerLook}
            placed={travelerLook === "place" ? placed : PAGE_WIDGET_IDS}
            ref={travelerRef}
            resolved={resolved}
            showSlots={travelerLook === "place"}
            slots={travelerSlots}
            themeId={state.themeId}
          />
        ) : null}
      </div>
    </LandingPreviewProvider>
  );
}
