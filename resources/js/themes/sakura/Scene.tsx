"use client";

import { useEffect, useRef } from "react";

import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import { SAKURA_POSTER, SAKURA_VIDEO } from "./palette";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export default function SakuraScene({ compact }: ThemeSceneProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sources = compact ? SAKURA_VIDEO.low : SAKURA_VIDEO.high;

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia(REDUCED_MOTION_QUERY)
        : null;
    let reduced = media ? media.matches : false;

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
      reduced = media?.matches ?? false;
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
  }, [compact]);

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
    </div>
  );
}
