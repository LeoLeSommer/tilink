"use client";

import { useEffect, useRef, useState } from "react";

import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import { CausticRenderer } from "./caustics";
import {
  canvasPixelSize,
  MIN_FRAME_INTERVAL_MS,
  PREFERS_REDUCED_MOTION_QUERY,
  prefersReducedMotion,
  shouldAnimate,
  shouldReduceMotion,
} from "./motion";
import { poolPreviewBackdrop } from "./palette";

export default function PoolScene({
  colors,
  compact,
  mode,
  reducedMotion,
}: ThemeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CausticRenderer | null>(null);
  const paletteRef = useRef({ colors, mode });
  const compactRef = useRef(compact);
  const reducedMotionRef = useRef(reducedMotion);
  const syncReducedRef = useRef<() => void>(() => undefined);
  const reducedRef = useRef(false);
  const [fallback, setFallback] = useState(false);

  paletteRef.current = { colors, mode };
  compactRef.current = compact;
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;

    if (!container || !canvas) {
      return;
    }

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    });

    if (!gl) {
      setFallback(true);

      return;
    }

    let renderer: CausticRenderer;

    try {
      renderer = new CausticRenderer(gl, paletteRef.current.mode);
    } catch {
      setFallback(true);

      return;
    }

    rendererRef.current = renderer;
    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia(PREFERS_REDUCED_MOTION_QUERY)
        : null;
    const isReducedNow = () =>
      shouldReduceMotion(
        reducedMotionRef.current,
        media ? media.matches : prefersReducedMotion(),
      );

    reducedRef.current = isReducedNow();

    let raf = 0;
    let running = false;
    let lastRender = performance.now();
    let observer: ResizeObserver | null = null;
    let failed = false;

    const stop = () => {
      if (!running) {
        return;
      }

      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const frame = (now: number) => {
      if (!running || failed) {
        return;
      }

      if (now - lastRender >= MIN_FRAME_INTERVAL_MS) {
        const elapsed = (now - lastRender) / 1000;

        lastRender = now;
        renderer.renderFrame(elapsed);
      }

      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (
        failed ||
        running ||
        !shouldAnimate(
          reducedRef.current,
          document.visibilityState === "hidden",
        )
      ) {
        return;
      }

      running = true;
      lastRender = performance.now();
      raf = requestAnimationFrame(frame);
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
        renderer.drawStatic();
      } else {
        start();
      }
    };

    syncReducedRef.current = onMotionChange;

    const onContextLost = (event: Event) => {
      event.preventDefault();
      failToFallback();
    };

    const teardown = () => {
      stop();
      syncReducedRef.current = () => undefined;
      observer?.disconnect();
      observer = null;
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      media?.removeEventListener("change", onMotionChange);
      renderer.dispose();

      if (rendererRef.current === renderer) {
        rendererRef.current = null;
      }
    };

    const failToFallback = () => {
      if (failed) {
        return;
      }

      failed = true;
      teardown();
      setFallback(true);
    };

    const applySize = () => {
      if (failed) {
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

        renderer.setViewport(pixels.width, pixels.height);

        if (reducedRef.current) {
          renderer.drawStatic();
        } else {
          renderer.renderFrame(0);
        }
      } catch {
        failToFallback();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onContextLost);
    media?.addEventListener("change", onMotionChange);
    observer = new ResizeObserver(applySize);
    observer.observe(container);
    applySize();
    start();

    return () => {
      failed = true;
      teardown();
    };
  }, []);

  useEffect(() => {
    syncReducedRef.current();
  }, [reducedMotion]);

  useEffect(() => {
    const renderer = rendererRef.current;

    if (!renderer) {
      return;
    }

    renderer.setMode(mode);

    if (reducedRef.current) {
      renderer.drawStatic();
    } else {
      renderer.renderFrame(0);
    }
  }, [mode]);

  return (
    <div className="absolute inset-0 overflow-hidden" ref={containerRef}>
      {fallback ? (
        <span
          aria-hidden
          className="pool-fallback absolute inset-0"
          style={{
            backgroundColor: colors.background,
            backgroundImage: poolPreviewBackdrop(mode),
          }}
        />
      ) : (
        <canvas aria-hidden className="pool-canvas" ref={canvasRef} />
      )}
    </div>
  );
}
