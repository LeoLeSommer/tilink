"use client";

import { Link } from "@inertiajs/react";
import { CircleAlert, Lock, Pause, Play, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import type { VideoWidgetData } from "@/features/home/widgets/video/types";
import { Skeleton } from "@/shared/components/ui/skeleton";
import useMediaUrl from "@/shared/hooks/useMediaUrl";
import usePremium from "@/shared/hooks/usePremium";
import useReducedMotion from "@/shared/hooks/useReducedMotion";

import VideoControls from "./VideoControls";

export type VideoWidgetProps = WidgetBodyProps<VideoWidgetData>;

export default function VideoWidget({ widget, editing }: VideoWidgetProps) {
  const { t, i18n } = useTranslation();
  const premium = usePremium();
  const reducedMotion = useReducedMotion();
  const { url, loading } = useMediaUrl(widget.uri);
  const { url: captionsUrl } = useMediaUrl(widget.captions);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const loop = widget.loop ?? false;
  const hasError = errorUrl !== null && errorUrl === url;
  const locked = editing && !premium;

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (editing || hasError) {
      video.pause();
      setControlsVisible(false);
      return;
    }

    if (reducedMotion) {
      video.pause();
      return;
    }

    if (loop) {
      video.muted = true;
      void video.play().catch(() => {});
    }
  }, [editing, hasError, loop, reducedMotion, url]);

  useEffect(() => {
    if (editing) {
      setControlsVisible(false);
    }
  }, [editing]);

  if (locked) {
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center gap-2 bg-muted px-2 text-center">
        <Lock
          aria-hidden
          className="size-7 text-surface-foreground"
          strokeWidth={1.8}
        />
        <span className="text-sm font-semibold text-foreground">
          {t("home.widgets.common.premiumLabel")}
        </span>
        <Link
          className="text-xs font-medium text-primary underline-offset-2 hover:underline"
          href="/premium"
        >
          {t("home.widgets.common.upgrade")}
        </Link>
      </div>
    );
  }

  if (widget.uri === "") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-muted px-2">
        <Video className="size-7 text-surface-foreground" strokeWidth={1.8} />
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-sm font-semibold text-foreground">
            {t("home.widgets.video.empty")}
          </span>
          <span className="text-center text-xs text-muted-foreground">
            {t("home.widgets.video.emptyHint")}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex-1 overflow-hidden bg-black"
      ref={containerRef}
    >
      {loading || url === "" ? (
        <Skeleton className="h-full w-full rounded-none" />
      ) : (
        <div
          className={`h-full w-full ${editing ? "pointer-events-none" : ""}`}
        >
          <video
            className="h-full w-full object-cover"
            controls={false}
            crossOrigin="anonymous"
            loop={loop}
            onError={() => setErrorUrl(url)}
            onPause={() => setPlaying(false)}
            onPlay={() => setPlaying(true)}
            playsInline
            preload="metadata"
            ref={videoRef}
            src={url}
          >
            {captionsUrl !== "" ? (
              <track
                default
                kind="captions"
                label={t("home.widgets.video.captions")}
                src={captionsUrl}
                srcLang={i18n.language?.slice(0, 2) ?? "en"}
              />
            ) : null}
          </video>
        </div>
      )}

      {!editing && url !== "" && !hasError ? (
        <>
          <button
            aria-label={t(
              controlsVisible
                ? "home.widgets.video.hideControls"
                : "home.widgets.video.showControls",
            )}
            className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
            onClick={() => setControlsVisible((visible) => !visible)}
            type="button"
          />
          {controlsVisible ? (
            <VideoControls
              containerRef={containerRef}
              onHide={() => setControlsVisible(false)}
              videoRef={videoRef}
            />
          ) : (
            <button
              aria-label={t(
                playing
                  ? "home.widgets.video.pause"
                  : "home.widgets.video.play",
              )}
              className="absolute right-2 bottom-2 z-20 flex size-9 items-center justify-center rounded-full bg-black/75 text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              onClick={(event) => {
                event.stopPropagation();

                const video = videoRef.current;

                if (!video) {
                  return;
                }

                if (video.paused || video.ended) {
                  void video.play().catch(() => {});
                } else {
                  video.pause();
                }
              }}
              type="button"
            >
              {playing ? (
                <Pause aria-hidden className="size-4" />
              ) : (
                <Play aria-hidden className="size-4" />
              )}
            </button>
          )}
        </>
      ) : null}

      {hasError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/70 px-3 text-white">
          <CircleAlert className="size-5" />
          <span className="text-center text-xs font-medium">
            {t("home.widgets.video.error")}
          </span>
        </div>
      ) : null}
    </div>
  );
}
