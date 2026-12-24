"use client";

import { useEffect, useRef, useState } from "react";

import type { ThemeMode } from "@/themes/themeTypes";
import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import { cssColorToUnitRgb } from "./colors";
import { loadCrackMasks } from "./masks";
import {
  canvasPixelSize,
  MIN_FRAME_INTERVAL_MS,
  PREFERS_REDUCED_MOTION_QUERY,
  prefersReducedMotion,
  shouldAnimate,
} from "./motion";
import { CracksRenderer, type CrackAppearance } from "./renderer";

const DEFAULT_INK_OPACITY = 0.22;
const DEFAULT_ACCENT_OPACITY = 0.2;

function readOpacity(
  style: CSSStyleDeclaration,
  property: string,
  fallback: number,
): number {
  const value = Number.parseFloat(style.getPropertyValue(property));

  return Number.isFinite(value) ? value : fallback;
}

function readLayerAppearance(
  inkLayer: HTMLElement,
  accentLayer: HTMLElement,
  mode: ThemeMode,
): CrackAppearance {
  return {
    ink: cssColorToUnitRgb(getComputedStyle(inkLayer).backgroundColor),
    accent: cssColorToUnitRgb(getComputedStyle(accentLayer).backgroundColor),
    mode,
  };
}

export default function CracksScene({
  colors,
  compact,
  mode,
}: ThemeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inkLayerRef = useRef<HTMLSpanElement>(null);
  const accentLayerRef = useRef<HTMLSpanElement>(null);
  const rendererRef = useRef<CracksRenderer | null>(null);
  const compactRef = useRef(compact);
  const modeRef = useRef(mode);
  const reducedRef = useRef(false);
  const [ready, setReady] = useState(false);

  compactRef.current = compact;
  modeRef.current = mode;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const inkLayer = inkLayerRef.current;
    const accentLayer = accentLayerRef.current;

    if (!container || !canvas || !inkLayer || !accentLayer) {
      return;
    }

    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia(PREFERS_REDUCED_MOTION_QUERY)
        : null;
    const isReducedNow = () => (media ? media.matches : prefersReducedMotion());

    reducedRef.current = isReducedNow();

    let cancelled = false;
    let renderer: CracksRenderer | null = null;
    let raf = 0;
    let running = false;
    let failed = false;
    let shown = false;
    let inView = true;
    let lastRender = performance.now();
    let observer: ResizeObserver | null = null;
    let intersection: IntersectionObserver | null = null;

    const stop = () => {
      if (!running) {
        return;
      }

      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const frame = (now: number) => {
      if (!running || failed || !renderer) {
        return;
      }

      if (now - lastRender >= MIN_FRAME_INTERVAL_MS) {
        const elapsed = (now - lastRender) / 1000;

        lastRender = now;
        renderer.renderFrame(elapsed);
      }

      raf = requestAnimationFrame(frame);
    };

    const isHidden = () => document.visibilityState === "hidden" || !inView;

    const start = () => {
      if (
        failed ||
        running ||
        !renderer ||
        !shouldAnimate(reducedRef.current, isHidden())
      ) {
        return;
      }

      running = true;
      lastRender = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const showCanvas = () => {
      if (failed || !renderer || reducedRef.current) {
        return;
      }

      renderer.renderFrame(0);

      if (!shown) {
        shown = true;
        setReady(true);
      }
    };

    const hideCanvas = () => {
      if (!shown) {
        return;
      }

      shown = false;
      setReady(false);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        stop();
      } else {
        start();
      }
    };

    const onMotionChange = () => {
      const reduced = isReducedNow();

      reducedRef.current = reduced;

      if (reduced) {
        stop();
        hideCanvas();
      } else {
        showCanvas();
        start();
      }
    };

    const onIntersection = (entries: IntersectionObserverEntry[]) => {
      inView = entries[entries.length - 1]?.isIntersecting ?? true;

      if (inView) {
        start();
      } else {
        stop();
      }
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();

      if (cancelled) {
        return;
      }

      failed = true;
      hideCanvas();
      teardown();
    };

    const teardown = () => {
      stop();
      observer?.disconnect();
      observer = null;
      intersection?.disconnect();
      intersection = null;
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      media?.removeEventListener("change", onMotionChange);
      renderer?.dispose();

      if (rendererRef.current === renderer) {
        rendererRef.current = null;
      }
    };

    const applySize = () => {
      if (failed || !renderer) {
        return;
      }

      const rect = container.getBoundingClientRect();

      if (rect.width < 1 || rect.height < 1) {
        return;
      }

      try {
        const pixels = canvasPixelSize(
          rect.width,
          rect.height,
          window.devicePixelRatio,
          compactRef.current,
        );

        if (canvas.width !== pixels.width || canvas.height !== pixels.height) {
          canvas.width = pixels.width;
          canvas.height = pixels.height;
        }

        renderer.setViewport(
          pixels.width,
          pixels.height,
          rect.width,
          rect.height,
        );

        if (reducedRef.current) {
          stop();
          hideCanvas();
        } else {
          showCanvas();
          start();
        }
      } catch {
        failed = true;
        hideCanvas();
        teardown();
      }
    };

    const setup = async () => {
      try {
        const masks = await loadCrackMasks();

        if (cancelled) {
          return;
        }

        const gl = canvas.getContext("webgl", {
          alpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          premultipliedAlpha: true,
        });

        if (!gl) {
          failed = true;

          return;
        }

        const containerStyle = window.getComputedStyle(container);

        renderer = new CracksRenderer(gl, masks, {
          appearance: readLayerAppearance(
            inkLayer,
            accentLayer,
            modeRef.current,
          ),
          inkOpacity: readOpacity(
            containerStyle,
            "--cracks-ink-opacity",
            DEFAULT_INK_OPACITY,
          ),
          accentOpacity: readOpacity(
            containerStyle,
            "--cracks-accent-opacity",
            DEFAULT_ACCENT_OPACITY,
          ),
        });
        rendererRef.current = renderer;

        if (cancelled) {
          teardown();

          return;
        }

        reducedRef.current = isReducedNow();

        canvas.addEventListener("webglcontextlost", onContextLost);
        document.addEventListener("visibilitychange", onVisibility);
        media?.addEventListener("change", onMotionChange);

        if (typeof IntersectionObserver !== "undefined") {
          intersection = new IntersectionObserver(onIntersection, {
            rootMargin: "80px",
          });
          intersection.observe(container);
        }

        if (typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(applySize);
          observer.observe(container);
        }

        applySize();

        if (reducedRef.current) {
          stop();
          hideCanvas();
        } else {
          start();
        }
      } catch {
        if (cancelled) {
          return;
        }

        failed = true;
        hideCanvas();
        teardown();
      }
    };

    void setup();

    return () => {
      cancelled = true;
      failed = true;
      teardown();
    };
  }, []);

  useEffect(() => {
    const renderer = rendererRef.current;
    const inkLayer = inkLayerRef.current;
    const accentLayer = accentLayerRef.current;

    if (!renderer || !inkLayer || !accentLayer) {
      return;
    }

    renderer.setAppearance(readLayerAppearance(inkLayer, accentLayer, mode));

    if (!reducedRef.current) {
      renderer.renderFrame(0);
    }
  }, [colors, mode]);

  return (
    <div
      className="cracks-scene absolute inset-0 overflow-hidden"
      data-ready={ready ? "true" : "false"}
      ref={containerRef}
    >
      <span aria-hidden className="ambience-cracks" ref={inkLayerRef} />
      <span
        aria-hidden
        className="ambience-cracks-accent"
        ref={accentLayerRef}
      />
      <canvas aria-hidden className="cracks-canvas" ref={canvasRef} />
      <span aria-hidden className="ambience-grain" />
    </div>
  );
}
