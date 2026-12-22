"use client";

import { useEffect, useRef } from "react";

import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import { CLOUD_POSTER, CLOUD_VIDEO } from "./palette";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export default function CloudScene({
  compact,
  reducedMotion,
}: ThemeSceneProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sources = compact ? CLOUD_VIDEO.low : CLOUD_VIDEO.high;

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
      className={`theme-cloud-scene${
        compact ? " theme-cloud-scene-compact" : ""
      }`}
    >
      <img aria-hidden className="theme-cloud-poster" src={CLOUD_POSTER} />
      <video
        className="theme-cloud-video"
        loop
        muted
        playsInline
        poster={CLOUD_POSTER}
        preload="metadata"
        ref={videoRef}
      >
        <source src={sources.mp4} type="video/mp4" />
        <source src={sources.webm} type="video/webm" />
      </video>
      <span aria-hidden className="theme-cloud-veil" />
      <span aria-hidden className="theme-cloud-glow" />
      <span aria-hidden className="theme-cloud-rays" />
      <span aria-hidden className="theme-cloud-mist theme-cloud-mist-a" />
      <span aria-hidden className="theme-cloud-mist theme-cloud-mist-b" />
    </div>
  );
}
