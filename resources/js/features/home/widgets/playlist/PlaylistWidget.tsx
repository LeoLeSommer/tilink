"use client";

import { cn } from "cn";
import { CircleAlert, ListMusic, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  announcePlayback,
  subscribeToPlayback,
} from "@/features/home/helpers/audioPlayback";
import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import {
  clampPlaylistIndex,
  nextPlaylistIndex,
  playlistTrackKeys,
} from "@/features/home/widgets/playlist/playlist";
import type {
  PlaylistTrack,
  PlaylistWidgetData,
} from "@/features/home/widgets/playlist/types";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type PlaylistWidgetProps = WidgetBodyProps<PlaylistWidgetData>;

export default function PlaylistWidget({
  cardId,
  widget,
  editing,
  onFocus,
  onOpenOverlay,
}: PlaylistWidgetProps) {
  const { t } = useTranslation();
  const tracks = widget.tracks;
  const count = tracks.length;
  const keys = playlistTrackKeys(tracks);
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failedUris, setFailedUris] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const audioRef = useRef<HTMLAudioElement>(null);
  const pendingPlayRef = useRef(false);
  const safeIndex = clampPlaylistIndex(activeIndex, count);
  const activeTrack = tracks[safeIndex];
  const activeUri = activeTrack?.uri ?? "";
  const { url: activeUrl } = useMediaUrl(activeUri);
  const syncDuration = useCallback((audio: HTMLAudioElement) => {
    setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
  }, []);

  useEffect(() => {
    if (count === 0) {
      if (activeIndex !== 0) {
        setActiveIndex(0);
      }

      return;
    }

    if (activeIndex !== safeIndex) {
      setActiveIndex(safeIndex);
    }
  }, [activeIndex, count, safeIndex]);

  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);

    const audio = audioRef.current;

    // The SSR <audio> can finish loading metadata before hydration attaches
    // the media listeners, so seed the duration from the element itself.
    if (audio && audio.readyState >= 1) {
      syncDuration(audio);
    }
  }, [activeUri, syncDuration]);

  useEffect(() => {
    if (!editing) {
      return;
    }

    audioRef.current?.pause();
    pendingPlayRef.current = false;
    setPlaying(false);
  }, [editing]);

  useEffect(
    () =>
      subscribeToPlayback((ownerId) => {
        if (ownerId !== cardId) {
          audioRef.current?.pause();
        }
      }),
    [cardId],
  );

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio || editing || activeUrl === "" || !pendingPlayRef.current) {
      return;
    }

    pendingPlayRef.current = false;
    syncDuration(audio);
    audio.currentTime = 0;
    void audio.play().catch(() => {});
  }, [activeIndex, activeUrl, editing, syncDuration]);

  if (count === 0 || !activeTrack) {
    const emptyBody = (
      <>
        <ListMusic
          aria-hidden
          className="size-7 text-surface-foreground"
          strokeWidth={1.8}
        />
        {editing ? (
          <span className="flex flex-col items-center gap-0.5">
            <span className="text-sm font-semibold text-foreground">
              {t("home.widgets.playlist.empty")}
            </span>
            <span className="text-center text-xs text-muted-foreground">
              {t("home.widgets.playlist.emptyHint")}
            </span>
          </span>
        ) : (
          <span className="text-sm font-semibold text-foreground">
            {t("home.widgets.playlist.visitorEmpty")}
          </span>
        )}
      </>
    );

    return (
      <div className="flex flex-1 flex-col bg-muted">
        {editing ? (
          <button
            aria-label={t("home.widgets.playlist.empty")}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 px-3 text-center select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 [-webkit-touch-callout:none]"
            data-grid-drag=""
            onClick={() => onOpenOverlay?.()}
            onFocus={onFocus}
            type="button"
          >
            {emptyBody}
          </button>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-3 text-center">
            {emptyBody}
          </div>
        )}
      </div>
    );
  }

  const isFailed = (uri: string) => failedUris.includes(uri);
  const labelFor = (track: PlaylistTrack) =>
    track.title?.trim() || t("home.widgets.playlist.untitled");
  const progress =
    duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;

  const handleRowClick = (index: number) => {
    const audio = audioRef.current;
    const track = tracks[index];

    if (!audio || editing || !track || isFailed(track.uri)) {
      return;
    }

    if (index === safeIndex) {
      if (audio.paused || audio.ended) {
        audio.currentTime = 0;
        syncDuration(audio);
        void audio.play().catch(() => {});
      } else {
        audio.pause();
      }

      return;
    }

    pendingPlayRef.current = true;
    setActiveIndex(index);
  };

  const handleEnded = () => {
    setPlaying(false);
    setCurrentTime(0);

    let next = nextPlaylistIndex(safeIndex, count);

    while (next >= 0) {
      const candidate = tracks[next];

      if (candidate && !isFailed(candidate.uri)) {
        pendingPlayRef.current = true;
        setActiveIndex(next);
        return;
      }

      next = nextPlaylistIndex(next, count);
    }
  };

  const handleError = () => {
    if (activeUri === "" || !activeTrack) {
      return;
    }

    pendingPlayRef.current = false;
    setPlaying(false);
    setFailedUris((previous) =>
      previous.includes(activeUri) ? previous : [...previous, activeUri],
    );
    setAnnouncement(
      t("home.widgets.playlist.errorAnnouncement", {
        name: labelFor(activeTrack),
      }),
    );
  };

  return (
    <div className="relative flex h-full w-full flex-col">
      <audio
        onDurationChange={(event) => syncDuration(event.currentTarget)}
        onEnded={handleEnded}
        onError={handleError}
        onLoadedMetadata={(event) => syncDuration(event.currentTarget)}
        onPause={() => setPlaying(false)}
        onPlay={() => {
          setPlaying(true);
          announcePlayback(cardId);
        }}
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        preload="metadata"
        ref={audioRef}
        src={activeUrl}
      />
      <span aria-live="polite" className="sr-only" role="status">
        {announcement}
      </span>
      <div
        aria-hidden={editing ? true : undefined}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
        inert={editing ? true : undefined}
      >
        <ul className="flex flex-col gap-2">
          {tracks.map((track, index) => {
            const failed = isFailed(track.uri);
            const active = index === safeIndex;
            const isPlaying = active && playing;
            const title = labelFor(track);
            const artist = track.artist?.trim() ?? "";
            const label = failed
              ? t("home.widgets.playlist.errorAnnouncement", { name: title })
              : t(
                  isPlaying
                    ? "home.widgets.playlist.pause"
                    : "home.widgets.playlist.play",
                  { name: title },
                );

            return (
              <li key={keys[index]}>
                <button
                  aria-current={active ? "true" : undefined}
                  aria-label={label}
                  className={cn(
                    "relative flex min-h-11 w-full cursor-pointer items-center gap-2 overflow-hidden rounded-xl px-2 py-1.5 pb-2 text-left transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    active && "bg-accent/60",
                    failed && "cursor-not-allowed",
                  )}
                  disabled={failed}
                  onClick={() => handleRowClick(index)}
                  type="button"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full",
                      isPlaying
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground/80",
                      failed && "text-destructive",
                    )}
                  >
                    {failed ? (
                      <CircleAlert className="size-4" />
                    ) : isPlaying ? (
                      <Pause className="size-4" />
                    ) : (
                      <Play className="size-4" />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="line-clamp-1 text-sm font-medium text-foreground">
                      {title}
                    </span>
                    {artist !== "" ? (
                      <span className="line-clamp-1 text-xs text-muted-foreground">
                        {artist}
                      </span>
                    ) : null}
                  </span>
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-[3px] overflow-hidden bg-primary/15"
                    >
                      <span
                        className="block h-full bg-primary"
                        style={{ width: `${progress * 100}%` }}
                      />
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
