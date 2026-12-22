"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";

import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import { SAKURA_POSTER, SAKURA_VIDEO } from "./palette";
import { sakuraPetals } from "./petals";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export default function SakuraScene({
  compact,
  reducedMotion,
}: ThemeSceneProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sources = compact ? SAKURA_VIDEO.low : SAKURA_VIDEO.high;
  const petals = sakuraPetals(compact);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia(REDUCED_MOTION_QUERY)
        : null;
    const shouldReduce = () => reducedMotion || (media?.matches ?? false);
    let reduced = shouldReduce();

    const sync = () => {
      if (reduced || document.hidden) {
        video.pause();

        return;
      }

      const playing = video.play();

      void playing?.catch(() => {
        // Autoplay can be blocked before user interaction; the poster stays visible.
      });
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        video.pause();
      } else {
        sync();
      }
    };

    const onMotionChange = () => {
      reduced = shouldReduce();
      sync();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    media?.addEventListener("change", onMotionChange);
    sync();

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      media?.removeEventListener("change", onMotionChange);
      video.pause();
    };
  }, [compact, reducedMotion]);

  return (
    <div
      className={`theme-sakura-scene${
        compact ? " theme-sakura-scene-compact" : ""
      }`}
    >
      <img aria-hidden className="theme-sakura-poster" src={SAKURA_POSTER} />
      <video
        className="theme-sakura-video"
        loop
        muted
        playsInline
        poster={SAKURA_POSTER}
        preload="metadata"
        ref={videoRef}
      >
        <source src={sources.mp4} type="video/mp4" />
        <source src={sources.webm} type="video/webm" />
      </video>
      <span aria-hidden className="theme-sakura-veil" />
      <span aria-hidden className="theme-sakura-petals">
        {petals.map((petal, index) => (
          <span
            className="theme-sakura-petal"
            key={index}
            style={
              {
                "--t": petal.top,
                "--w": petal.width,
                "--dur": petal.duration,
                "--delay": petal.delay,
                "--drift": petal.drift,
                "--c": petal.color,
              } as CSSProperties
            }
          />
        ))}
      </span>
    </div>
  );
}
