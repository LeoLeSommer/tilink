"use client";

import { cn } from "cn";
import { CircleAlert, Music, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  announcePlayback,
  subscribeToPlayback,
} from "@/features/home/helpers/audioPlayback";
import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import { formatTime } from "@/features/home/widgets/music/time";
import type { MusicWidgetData } from "@/features/home/widgets/music/types";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type MusicWidgetProps = WidgetBodyProps<MusicWidgetData>;

function MusicCover({
  uri,
  className,
  iconClassName,
}: {
  uri?: string;
  className?: string;
  iconClassName?: string;
}) {
  const { url, loading } = useMediaUrl(uri);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const showImage = !loading && url !== "" && errorUrl !== url;

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-gradient-to-br from-primary/15 to-muted",
        className,
      )}
    >
      {showImage ? (
        <img
          alt=""
          className="h-full w-full object-cover"
          draggable={false}
          onError={() => setErrorUrl(url)}
          src={url}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center">
          <Music aria-hidden className={iconClassName} strokeWidth={1.8} />
        </span>
      )}
    </div>
  );
}

export default function MusicWidget({
  cardId,
  widget,
  size,
  editing,
}: MusicWidgetProps) {
  const { t } = useTranslation();
  const { url, loading } = useMediaUrl(widget.uri);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [ready, setReady] = useState(false);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const hasError = errorUrl !== null && errorUrl === url;
  const isLoading = loading || url === "" || (!ready && !hasError);
  const trackTitle = widget.title?.trim() || t("home.widgets.music.untitled");
  const artist = widget.artist?.trim() ?? "";

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setReady(false);
    setErrorUrl(null);
  }, [url]);

  useEffect(() => {
    if (!editing) {
      return;
    }

    audioRef.current?.pause();
    setPlaying(false);
  }, [editing]);

  useEffect(
    () =>
      subscribeToPlayback((activeId) => {
        if (activeId !== cardId) {
          audioRef.current?.pause();
        }
      }),
    [cardId],
  );

  if (widget.uri === "") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-muted px-3 text-center">
        <Music
          aria-hidden
          className="size-7 text-surface-foreground"
          strokeWidth={1.8}
        />
        {editing ? (
          <span className="flex flex-col items-center gap-0.5">
            <span className="text-sm font-semibold text-foreground">
              {t("home.widgets.music.empty")}
            </span>
            <span className="text-center text-xs text-muted-foreground">
              {t("home.widgets.music.emptyHint")}
            </span>
          </span>
        ) : (
          <span className="text-sm font-semibold text-foreground">
            {t("home.widgets.music.visitorEmpty")}
          </span>
        )}
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-muted px-3 text-center text-muted-foreground">
        <CircleAlert className="size-6" strokeWidth={1.8} />
        <span className="text-xs font-medium">
          {t("home.widgets.music.error")}
        </span>
      </div>
    );
  }

  const handleTogglePlayback = () => {
    const audio = audioRef.current;

    if (!audio || editing || isLoading) {
      return;
    }

    if (audio.paused || audio.ended) {
      void audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  const handleSeek = (value: number) => {
    const audio = audioRef.current;

    if (!audio || duration <= 0) {
      return;
    }

    const clamped = Math.min(Math.max(value, 0), duration);

    audio.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const syncDuration = (audio: HTMLAudioElement) => {
    setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
  };

  const audioElement = (
    <audio
      onDurationChange={(event) => syncDuration(event.currentTarget)}
      onEnded={() => setPlaying(false)}
      onError={() => {
        setErrorUrl(url);
        setPlaying(false);
        setReady(false);
      }}
      onLoadedMetadata={(event) => {
        syncDuration(event.currentTarget);
        setReady(true);
      }}
      onPause={() => setPlaying(false)}
      onPlay={() => {
        setPlaying(true);
        announcePlayback(cardId);
      }}
      onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
      preload="metadata"
      ref={audioRef}
      src={url}
    />
  );

  const seekInput = (
    <input
      aria-label={`${t("home.widgets.music.seek")} — ${trackTitle}`}
      className="h-4 w-full cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed"
      disabled={isLoading}
      max={duration > 0 ? duration : 0}
      min={0}
      onChange={(event) => handleSeek(Number(event.currentTarget.value))}
      step={0.1}
      type="range"
      value={duration > 0 ? Math.min(currentTime, duration) : 0}
    />
  );

  const playButtonClassName = size === "4x4" ? "size-11" : "size-9";
  const playIconClassName = size === "4x4" ? "size-5" : "size-4";
  const playButton = (
    <Button
      aria-label={t(
        playing ? "home.widgets.music.pause" : "home.widgets.music.play",
        { name: trackTitle },
      )}
      className={cn(
        "shrink-0 rounded-full motion-reduce:transition-none",
        playButtonClassName,
      )}
      disabled={isLoading}
      onClick={handleTogglePlayback}
      size="icon-lg"
      type="button"
    >
      {playing ? (
        <Pause className={playIconClassName} />
      ) : (
        <Play className={playIconClassName} />
      )}
    </Button>
  );

  if (size === "4x2") {
    return (
      <div className="relative flex h-full w-full flex-col">
        {audioElement}
        <div
          aria-hidden={editing ? true : undefined}
          className="flex min-h-0 flex-1 items-stretch gap-3 p-3"
          inert={editing ? true : undefined}
        >
          <div className="relative aspect-square shrink-0 self-stretch overflow-hidden rounded-lg">
            <MusicCover
              className="h-full w-full"
              iconClassName="size-8 text-muted-foreground"
              uri={widget.cover}
            />
            {isLoading ? (
              <Skeleton className="absolute inset-0 rounded-none" />
            ) : null}
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            <div className="min-w-0">
              <p className="line-clamp-2 text-base font-semibold leading-tight text-foreground">
                {trackTitle}
              </p>
              {artist !== "" ? (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {artist}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-1">
              {seekInput}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs tabular-nums text-muted-foreground">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
                {playButton}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (size === "4x4") {
    return (
      <div className="relative flex h-full w-full flex-col">
        {audioElement}
        <div
          aria-hidden={editing ? true : undefined}
          className="flex min-h-0 flex-1 flex-col gap-3 p-4"
          inert={editing ? true : undefined}
        >
          <div className="relative min-h-0 flex-1">
            <MusicCover
              className="h-full w-full rounded-xl"
              iconClassName="size-12 text-muted-foreground"
              uri={widget.cover}
            />
            {isLoading ? (
              <Skeleton className="absolute inset-0 rounded-xl" />
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold leading-tight text-foreground">
                {trackTitle}
              </p>
              {artist !== "" ? (
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {artist}
                </p>
              ) : null}
            </div>
            {seekInput}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs tabular-nums text-muted-foreground">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              {playButton}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col">
      {audioElement}
      <div
        aria-hidden={editing ? true : undefined}
        className="flex min-h-0 flex-1 flex-col"
        inert={editing ? true : undefined}
      >
        <div className="relative min-h-0 flex-1">
          <MusicCover
            className="h-full w-full rounded-xl"
            iconClassName="size-7 text-muted-foreground"
            uri={widget.cover}
          />
          {isLoading ? (
            <Skeleton className="absolute inset-0 rounded-xl" />
          ) : null}
        </div>
        <div className="flex flex-col gap-1 px-3 pb-3 pt-1.5">
          {seekInput}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight text-foreground">
                {trackTitle}
              </p>
              {artist !== "" ? (
                <p className="truncate text-xs leading-tight text-muted-foreground">
                  {artist}
                </p>
              ) : null}
            </div>
            {playButton}
          </div>
        </div>
      </div>
    </div>
  );
}
