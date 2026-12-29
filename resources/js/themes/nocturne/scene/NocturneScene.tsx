"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import useHydrated from "@/shared/hooks/useHydrated";
import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import {
  activeRibbonSpecs,
  advanceSceneTime,
  MIN_FRAME_INTERVAL_MS,
  moteParams,
  POT_H,
  POT_W,
  RIBBON_SPECS,
  ribbonOpacity,
  STATIC_TIME,
} from "../params";
import { loadAllBakedPairs, tileSvgUrl } from "./bake";
import {
  canvasPixelSize,
  PREFERS_REDUCED_MOTION_QUERY,
  prefersReducedMotion,
  shouldAnimate,
} from "./motion";
import { NocturneRenderer } from "./renderer";

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: true,
  antialias: true,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
  depth: false,
  stencil: false,
};

export default function NocturneScene({ compact, mode }: ThemeSceneProps) {
  const hydrated = useHydrated();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);
  const compactRef = useRef(compact);
  const reducedRef = useRef(false);
  const refreshRef = useRef<(() => void) | null>(null);
  const [fallback, setFallback] = useState(false);

  modeRef.current = mode;
  compactRef.current = compact;

  const motes = useMemo(() => moteParams(compact), [compact]);

  const fallbackStrips = useMemo(
    () =>
      fallback
        ? activeRibbonSpecs(compact).map((spec) => ({
            id: spec.id,
            src: tileSvgUrl(spec, mode),
            width: Math.round(POT_W * spec.scale * 1.3),
            height: Math.round(POT_H * spec.scale),
            leftPct: spec.cx * 100,
            topPct: spec.cy * 100,
            rotDeg: spec.rot,
            opacity: ribbonOpacity(spec, mode),
          }))
        : [],
    [fallback, compact, mode],
  );

  useEffect(() => {
    if (!hydrated || fallback) {
      return;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;

    if (!container || !canvas) {
      return;
    }

    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia(PREFERS_REDUCED_MOTION_QUERY)
        : null;
    const isReducedNow = () => (media ? media.matches : prefersReducedMotion());

    let cancelled = false;
    let failed = false;
    let tornDown = false;
    let ready = false;
    let running = false;
    let raf = 0;
    let inView = true;
    let reduced = isReducedNow();
    let timeSec = STATIC_TIME;
    let lastTick = performance.now();
    let lastDraw = 0;
    let cssW = 1;
    let cssH = 1;
    let renderer: NocturneRenderer | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    reducedRef.current = reduced;

    const stopLoop = () => {
      if (!running) {
        return;
      }

      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const drawAt = (t: number) => {
      if (!renderer) {
        return;
      }

      renderer.draw(t, activeRibbonSpecs(compactRef.current), modeRef.current);
    };

    const measure = () => {
      const rect = container.getBoundingClientRect();

      cssW = Math.max(1, rect.width || container.clientWidth || 1);
      cssH = Math.max(1, rect.height || container.clientHeight || 1);

      const pixels = canvasPixelSize(cssW, cssH, window.devicePixelRatio || 1);

      if (canvas.width !== pixels.width || canvas.height !== pixels.height) {
        canvas.width = pixels.width;
        canvas.height = pixels.height;
      }

      renderer?.setViewport(pixels.width, pixels.height, cssW, cssH);
    };

    const frame = (now: number) => {
      if (!running || failed || cancelled || !renderer) {
        return;
      }

      const rawDt = (now - lastTick) / 1000;

      lastTick = now;
      timeSec = advanceSceneTime(timeSec, rawDt);

      const minInterval = compactRef.current ? MIN_FRAME_INTERVAL_MS : 0;

      if (now - lastDraw >= minInterval) {
        lastDraw = now;
        drawAt(timeSec);
      }

      raf = requestAnimationFrame(frame);
    };

    const syncLoop = (forceRedraw: boolean) => {
      if (failed || cancelled || !ready || !renderer) {
        return;
      }

      const hidden = document.visibilityState === "hidden";
      const shouldRun = shouldAnimate(reduced, hidden, inView);

      if (shouldRun && !running) {
        running = true;
        lastTick = performance.now();
        lastDraw = 0;
        raf = requestAnimationFrame(frame);
      } else if (!shouldRun && running) {
        stopLoop();
      }

      if (!shouldRun && (forceRedraw || (!hidden && !running))) {
        drawAt(reduced ? STATIC_TIME : timeSec);
      } else if (forceRedraw && shouldRun) {
        drawAt(timeSec);
      }
    };

    const teardown = () => {
      if (tornDown) {
        return;
      }

      tornDown = true;
      stopLoop();
      resizeObserver?.disconnect();
      resizeObserver = null;
      intersectionObserver?.disconnect();
      intersectionObserver = null;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", applySize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      media?.removeEventListener("change", onMotionChange);
      renderer?.dispose();
      renderer = null;
    };

    const failToFallback = () => {
      if (failed || cancelled) {
        return;
      }

      failed = true;
      teardown();
      setFallback(true);
    };

    const applySize = () => {
      if (failed || cancelled) {
        return;
      }

      try {
        measure();

        if (ready) {
          syncLoop(true);
        }
      } catch {
        failToFallback();
      }
    };

    const onVisibility = () => {
      syncLoop(false);
    };

    const onMotionChange = () => {
      reduced = isReducedNow();
      reducedRef.current = reduced;
      syncLoop(true);
    };

    const onIntersection = (entries: IntersectionObserverEntry[]) => {
      inView = entries[entries.length - 1]?.isIntersecting ?? true;
      syncLoop(false);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      failToFallback();
    };

    refreshRef.current = () => {
      if (failed || cancelled || !ready) {
        return;
      }

      syncLoop(true);
    };

    const setup = async () => {
      try {
        // Size the canvas backing store before requesting the WebGL context.
        measure();

        const gl = canvas.getContext("webgl", CONTEXT_OPTIONS);

        if (!gl) {
          failToFallback();

          return;
        }

        renderer = new NocturneRenderer(gl);
        applySize();

        document.addEventListener("visibilitychange", onVisibility);
        window.addEventListener("resize", applySize);
        canvas.addEventListener("webglcontextlost", onContextLost);
        media?.addEventListener("change", onMotionChange);

        if (typeof IntersectionObserver !== "undefined") {
          intersectionObserver = new IntersectionObserver(onIntersection, {
            rootMargin: "80px",
          });
          intersectionObserver.observe(container);
        }

        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(applySize);
          resizeObserver.observe(container);
        }

        const pairs = await loadAllBakedPairs();

        if (cancelled || failed || !renderer) {
          return;
        }

        RIBBON_SPECS.forEach((spec, index) => {
          const pair = pairs[index];

          renderer?.uploadTexture(`${spec.id}:light`, pair.light.canvas);
          renderer?.uploadTexture(`${spec.id}:dark`, pair.dark.canvas);
        });

        ready = true;
        applySize();
        syncLoop(true);
      } catch {
        failToFallback();
      }
    };

    void setup();

    return () => {
      cancelled = true;
      teardown();
      refreshRef.current = null;
    };
  }, [hydrated, fallback]);

  useEffect(() => {
    refreshRef.current?.();
  }, [mode, compact]);

  if (!hydrated) {
    return null;
  }

  return (
    <div
      aria-hidden
      className="theme-nocturne-scene absolute inset-0 overflow-hidden"
      data-fallback={fallback ? "true" : "false"}
      ref={containerRef}
    >
      {fallback ? (
        <div className="theme-nocturne-fallback absolute inset-0">
          {fallbackStrips.map((strip) => (
            <img
              alt=""
              className="theme-nocturne-fallback-strip"
              key={strip.id}
              src={strip.src}
              style={{
                width: `${strip.width}px`,
                height: `${strip.height}px`,
                left: `${strip.leftPct}%`,
                top: `${strip.topPct}%`,
                transform: `translate(-50%, -50%) rotate(${strip.rotDeg}deg)`,
                opacity: strip.opacity,
              }}
            />
          ))}
        </div>
      ) : (
        <canvas aria-hidden className="theme-nocturne-gl" ref={canvasRef} />
      )}

      <div aria-hidden className="theme-nocturne-motes">
        {motes.map((mote) => (
          <span
            className="theme-nocturne-mote"
            key={mote.key}
            style={
              {
                width: `${mote.sizePx}px`,
                height: `${mote.sizePx}px`,
                left: `${mote.leftPct}%`,
                top: `${mote.topPct}%`,
                animationDuration: `${mote.durationS}s`,
                animationDelay: `${mote.delayS}s`,
                "--mx": `${mote.dxPx}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
