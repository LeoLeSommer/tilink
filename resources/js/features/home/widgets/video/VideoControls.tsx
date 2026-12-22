"use client";

import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";

export type VideoControlsProps = {
  containerRef: RefObject<HTMLDivElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  onHide: () => void;
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }

  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;

  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

export default function VideoControls({
  containerRef,
  videoRef,
  onHide,
}: VideoControlsProps) {
  const { t } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    const syncPlayback = () => {
      setIsPlaying(!video.paused && !video.ended);
      setCurrentTime(video.currentTime);
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    };
    const syncMuted = () => setIsMuted(video.muted);
    const syncFullscreen = () =>
      setIsFullscreen(document.fullscreenElement === containerRef.current);

    syncPlayback();
    syncMuted();
    syncFullscreen();

    video.addEventListener("play", syncPlayback);
    video.addEventListener("pause", syncPlayback);
    video.addEventListener("ended", syncPlayback);
    video.addEventListener("timeupdate", syncPlayback);
    video.addEventListener("loadedmetadata", syncPlayback);
    video.addEventListener("durationchange", syncPlayback);
    video.addEventListener("volumechange", syncMuted);
    document.addEventListener("fullscreenchange", syncFullscreen);

    return () => {
      video.removeEventListener("play", syncPlayback);
      video.removeEventListener("pause", syncPlayback);
      video.removeEventListener("ended", syncPlayback);
      video.removeEventListener("timeupdate", syncPlayback);
      video.removeEventListener("loadedmetadata", syncPlayback);
      video.removeEventListener("durationchange", syncPlayback);
      video.removeEventListener("volumechange", syncMuted);
      document.removeEventListener("fullscreenchange", syncFullscreen);
    };
  }, [containerRef, videoRef]);

  const togglePlay = () => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (video.paused || video.ended) {
      if (video.ended) {
        video.currentTime = 0;
      }

      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    video.muted = !video.muted;
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }

    if (container.requestFullscreen) {
      void container.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div
      aria-label={t("home.widgets.video.controls")}
      className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1 bg-gradient-to-t from-black/85 to-transparent px-2 pb-2 pt-6 text-white"
      onClick={(event) => event.stopPropagation()}
      role="group"
    >
      <div className="flex items-center gap-2">
        <span className="rounded bg-black/60 px-1 text-xs font-medium tabular-nums">
          {formatTime(currentTime)}
        </span>
        <input
          aria-label={t("home.widgets.video.seek")}
          aria-valuetext={formatTime(currentTime)}
          className="h-1 min-w-0 flex-1 cursor-pointer accent-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          max={duration > 0 ? duration : 0}
          min={0}
          onChange={(event) => {
            const video = videoRef.current;

            if (video) {
              video.currentTime = Number(event.target.value);
            }
          }}
          step={0.1}
          type="range"
          value={Math.min(currentTime, duration)}
        />
        <span className="rounded bg-black/60 px-1 text-xs font-medium tabular-nums">
          {formatTime(duration)}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          aria-label={t(
            isPlaying ? "home.widgets.video.pause" : "home.widgets.video.play",
          )}
          autoFocus
          className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          onClick={togglePlay}
          type="button"
        >
          {isPlaying ? (
            <Pause className="size-4" />
          ) : (
            <Play className="size-4" />
          )}
        </button>

        <button
          aria-label={t(
            isMuted ? "home.widgets.video.unmute" : "home.widgets.video.mute",
          )}
          className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          onClick={toggleMute}
          type="button"
        >
          {isMuted ? (
            <VolumeX className="size-4" />
          ) : (
            <Volume2 className="size-4" />
          )}
        </button>

        <span className="flex-1" />

        <button
          aria-label={t("home.widgets.video.hideControls")}
          className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          onClick={onHide}
          type="button"
        >
          <span className="text-xs font-semibold">×</span>
        </button>

        <button
          aria-label={t(
            isFullscreen
              ? "home.widgets.video.exitFullscreen"
              : "home.widgets.video.fullscreen",
          )}
          className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          onClick={toggleFullscreen}
          type="button"
        >
          {isFullscreen ? (
            <Minimize className="size-4" />
          ) : (
            <Maximize className="size-4" />
          )}
        </button>
      </div>
    </div>
  );
}
