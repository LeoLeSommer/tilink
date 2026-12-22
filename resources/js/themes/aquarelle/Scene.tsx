"use client";

import { useEffect, useRef, useState } from "react";

import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import {
  MIN_FRAME_INTERVAL_MS,
  PREFERS_REDUCED_MOTION_QUERY,
  prefersReducedMotion,
  shouldReduceMotion,
} from "./motion";
import { washBackdrop } from "./palette";
import {
  canvasPixelSize,
  maxStepsPerFrame,
  maxStepsPerSecond,
  simulationSize,
} from "./simulation";
import { WatercolorRenderer } from "./watercolor";

export default function AquarelleScene({
  colors,
  compact,
  mode,
  reducedMotion,
}: ThemeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<WatercolorRenderer | null>(null);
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

    const gl = canvas.getContext("webgl2");

    if (!gl || !gl.getExtension("EXT_color_buffer_float")) {
      setFallback(true);

      return;
    }

    let renderer: WatercolorRenderer;

    try {
      renderer = new WatercolorRenderer(
        gl,
        paletteRef.current.colors,
        paletteRef.current.mode,
      );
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
        reducedRef.current ||
        document.visibilityState === "hidden"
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

    const teardown = () => {
      stop();
      syncReducedRef.current = () => undefined;
      observer?.disconnect();
      observer = null;
      document.removeEventListener("visibilitychange", onVisibility);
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
        );

        if (canvas.width !== pixels.width || canvas.height !== pixels.height) {
          canvas.width = pixels.width;
          canvas.height = pixels.height;
        }

        renderer.setViewport(pixels.width, pixels.height);
        renderer.setMaxSteps(maxStepsPerFrame(compactRef.current));
        renderer.setStepsPerSecond(maxStepsPerSecond(compactRef.current));

        const size = simulationSize(
          rect.width / rect.height,
          compactRef.current,
        );
        const resized = renderer.setSize(size.width, size.height);

        if (reducedRef.current) {
          renderer.drawStatic();
        } else if (resized) {
          renderer.seed();
        }
      } catch {
        failToFallback();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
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

    renderer.setPalette(colors, mode);

    if (reducedRef.current) {
      renderer.drawStatic();
    }
  }, [colors, mode]);

  return (
    <div className="absolute inset-0 overflow-hidden" ref={containerRef}>
      {fallback ? (
        <span
          aria-hidden
          className="aquarelle-fallback absolute inset-0"
          style={{
            backgroundColor: colors.background,
            backgroundImage: washBackdrop(colors, mode),
          }}
        />
      ) : (
        <canvas aria-hidden className="aquarelle-canvas" ref={canvasRef} />
      )}
    </div>
  );
}
