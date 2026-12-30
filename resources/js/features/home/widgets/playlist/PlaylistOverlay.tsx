"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type ScreenReaderInstructions,
} from "@dnd-kit/core";
import {
  defaultAnimateLayoutChanges,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { GripVertical, ImagePlus, Lock, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetOverlayProps } from "@/features/home/widgets/definition";
import MusicCover from "@/features/home/widgets/music/MusicCover";
import { PLAYLIST_TEXT_MAX_LENGTH } from "@/features/home/widgets/playlist/model";
import {
  appendPlaylistTracks,
  FREE_PLAYLIST_TRACKS,
  movePlaylistTrack,
  PLAYLIST_MAX_TRACKS,
  playlistTrackKeys,
} from "@/features/home/widgets/playlist/playlist";
import {
  pickPlaylistCoverAsync,
  pickTracksAsync,
} from "@/features/home/widgets/playlist/picker";
import type {
  PlaylistTrack,
  PlaylistWidgetData,
} from "@/features/home/widgets/playlist/types";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import usePremium from "@/shared/hooks/usePremium";
import useReducedMotion from "@/shared/hooks/useReducedMotion";

const SORT_DURATION_MS = 220;
const MOUSE_ACTIVATION_DISTANCE = 6;
const ARROW_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

type SortablePlaylistRowProps = {
  id: string;
  track: PlaylistTrack;
  position: number;
  locked: boolean;
  reducedMotion: boolean;
  onUpdate: (patch: Partial<PlaylistTrack>) => void;
  onPickCover: () => void;
  onRemove: () => void;
};

function SortablePlaylistRow({
  id,
  track,
  position,
  locked,
  reducedMotion,
  onUpdate,
  onPickCover,
  onRemove,
}: SortablePlaylistRowProps) {
  const { t } = useTranslation();
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id,
    disabled: locked,
    animateLayoutChanges: reducedMotion
      ? () => false
      : defaultAnimateLayoutChanges,
    transition: reducedMotion
      ? null
      : {
          duration: SORT_DURATION_MS,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
  });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  };
  const title = track.title?.trim() || t("home.widgets.playlist.untitled");
  const titleInputId = `playlist-track-${position}-title`;
  const artistInputId = `playlist-track-${position}-artist`;

  return (
    <li
      className={cn(
        "grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 rounded-xl border border-border/70 bg-card/60 p-2 transition-opacity duration-200 sm:grid-cols-[auto_auto_minmax(0,1fr)_minmax(0,1fr)_auto]",
        isDragging && "opacity-40 ring-2 ring-primary/50",
      )}
      data-playlist-index={position}
      ref={setNodeRef}
      style={style}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label={`${t("home.widgets.playlist.dragTrack")} — ${title}`}
        className="flex size-7 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:cursor-grabbing disabled:pointer-events-none disabled:opacity-40"
        disabled={locked}
        ref={setActivatorNodeRef}
        type="button"
      >
        <GripVertical className="size-4" />
      </button>

      <button
        aria-label={`${t("home.widgets.playlist.pickCover")} — ${title}`}
        className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50"
        disabled={locked}
        onClick={onPickCover}
        type="button"
      >
        <MusicCover
          className="h-full w-full"
          iconClassName="size-4 text-muted-foreground"
          uri={track.cover}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute right-0 bottom-0 flex size-4 items-center justify-center rounded-tl-md bg-card/90 text-foreground"
        >
          <ImagePlus className="size-3" />
        </span>
      </button>

      <div className="col-span-4 col-start-1 row-start-2 min-w-0 sm:col-span-1 sm:col-start-3 sm:row-start-1">
        <Label className="sr-only" htmlFor={titleInputId}>
          {t("home.widgets.playlist.titleLabel")}
        </Label>
        <Input
          aria-label={`${t("home.widgets.playlist.titleLabel")} — ${title}`}
          autoComplete="off"
          disabled={locked}
          id={titleInputId}
          maxLength={PLAYLIST_TEXT_MAX_LENGTH}
          onBlur={(event) => {
            const trimmed = event.currentTarget.value.trim();

            onUpdate({ title: trimmed === "" ? undefined : trimmed });
          }}
          onChange={(event) =>
            onUpdate({
              title: event.target.value === "" ? undefined : event.target.value,
            })
          }
          placeholder={t("home.widgets.playlist.titlePlaceholder")}
          value={track.title ?? ""}
        />
      </div>

      <div className="col-span-4 col-start-1 row-start-3 min-w-0 sm:col-span-1 sm:col-start-4 sm:row-start-1">
        <Label className="sr-only" htmlFor={artistInputId}>
          {t("home.widgets.playlist.artistLabel")}
        </Label>
        <Input
          aria-label={`${t("home.widgets.playlist.artistLabel")} — ${title}`}
          autoComplete="off"
          disabled={locked}
          id={artistInputId}
          maxLength={PLAYLIST_TEXT_MAX_LENGTH}
          onBlur={(event) => {
            const trimmed = event.currentTarget.value.trim();

            onUpdate({ artist: trimmed === "" ? undefined : trimmed });
          }}
          onChange={(event) =>
            onUpdate({
              artist:
                event.target.value === "" ? undefined : event.target.value,
            })
          }
          placeholder={t("home.widgets.playlist.artistPlaceholder")}
          value={track.artist ?? ""}
        />
      </div>

      <Button
        aria-label={`${t("home.widgets.playlist.removeTrack")} — ${title}`}
        className="col-start-4 row-start-1 text-destructive hover:bg-destructive/10 hover:text-destructive sm:col-start-5"
        disabled={locked}
        onClick={onRemove}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        <Trash2 />
      </Button>
    </li>
  );
}

function withTrackPatch(
  track: PlaylistTrack,
  patch: Partial<PlaylistTrack>,
): PlaylistTrack {
  const next: PlaylistTrack = { ...track, ...patch };

  if (next.title === undefined) {
    delete next.title;
  }

  if (next.artist === undefined) {
    delete next.artist;
  }

  if (next.cover === undefined) {
    delete next.cover;
  }

  return next;
}

export default function PlaylistOverlay({
  widget,
  onChange,
  onClose,
}: WidgetOverlayProps<PlaylistWidgetData>) {
  const { t } = useTranslation();
  const premium = usePremium();
  const tracks = widget.tracks;
  const maxTracks = premium ? PLAYLIST_MAX_TRACKS : FREE_PLAYLIST_TRACKS;
  const locked = !premium && tracks.length > FREE_PLAYLIST_TRACKS;
  const isFull = tracks.length >= maxTracks;
  const reducedMotion = useReducedMotion();
  const itemKeys = playlistTrackKeys(tracks);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const bridgingRef = useRef(false);
  const activeIndex = activeKey === null ? -1 : itemKeys.indexOf(activeKey);
  const activeTrack = activeIndex >= 0 ? (tracks[activeIndex] ?? null) : null;

  useEffect(() => {
    if (activeKey === null) {
      return;
    }

    // Base UI's Dialog popup stops arrow-key propagation for its composite
    // widgets, which hides them from dnd-kit's document-level KeyboardSensor.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (bridgingRef.current || !ARROW_CODES.has(event.code)) {
        return;
      }

      event.preventDefault();
      bridgingRef.current = true;
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          code: event.code,
          key: event.key,
        }),
      );
      bridgingRef.current = false;
    };

    document.addEventListener("keydown", handleKeyDown, true);

    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [activeKey]);

  const nameFor = (id: string | number) => {
    const index = itemKeys.indexOf(String(id));
    const track = index >= 0 ? tracks[index] : undefined;

    return track?.title?.trim() || t("home.widgets.playlist.untitled");
  };
  const positionFor = (id: string | number) => {
    const index = itemKeys.indexOf(String(id));

    return index >= 0 ? index + 1 : 1;
  };
  const accessibility: {
    announcements: Announcements;
    screenReaderInstructions: ScreenReaderInstructions;
  } = {
    screenReaderInstructions: {
      draggable: t("home.widgets.playlist.moveInstructions"),
    },
    announcements: {
      onDragStart: ({ active }) =>
        t("home.widgets.playlist.dragPickedUp", {
          name: nameFor(active.id),
        }),
      onDragOver: ({ active, over }) =>
        over
          ? t("home.widgets.playlist.dragMovedTo", {
              name: nameFor(active.id),
              position: positionFor(over.id),
            })
          : undefined,
      onDragEnd: ({ active, over }) =>
        over
          ? t("home.widgets.playlist.dragDroppedAt", {
              name: nameFor(active.id),
              position: positionFor(over.id),
            })
          : t("home.widgets.playlist.dragCancelled"),
      onDragCancel: () => t("home.widgets.playlist.dragCancelled"),
    },
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: MOUSE_ACTIVATION_DISTANCE },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const commitTracks = (next: PlaylistTrack[]) => {
    if (next !== tracks) {
      onChange({ ...widget, tracks: next });
    }
  };

  const handleAdd = async () => {
    if (locked || isFull) {
      return;
    }

    try {
      const picked = await pickTracksAsync();

      if (picked.length === 0) {
        return;
      }

      const additions: PlaylistTrack[] = picked.map((track) => ({
        uri: track.uri,
        title: track.title,
      }));

      commitTracks(appendPlaylistTracks(tracks, additions, maxTracks));
    } catch {
      // Keep the current tracks when the picker cannot open.
    }
  };

  const handleUpdate = (index: number, patch: Partial<PlaylistTrack>) => {
    if (locked) {
      return;
    }

    commitTracks(
      tracks.map((track, trackIndex) =>
        trackIndex === index ? withTrackPatch(track, patch) : track,
      ),
    );
  };

  const handlePickCover = async (index: number) => {
    if (locked) {
      return;
    }

    try {
      const picked = await pickPlaylistCoverAsync();

      if (!picked) {
        return;
      }

      handleUpdate(index, { cover: picked.uri });
    } catch {
      // Keep the current cover when the picker cannot open.
    }
  };

  const handleRemove = (index: number) => {
    if (locked) {
      return;
    }

    commitTracks(tracks.filter((_, trackIndex) => trackIndex !== index));
  };

  const handleMove = (from: number, to: number) => {
    if (locked) {
      return;
    }

    commitTracks(movePlaylistTrack(tracks, from, to));
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveKey(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveKey(null);

    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const from = itemKeys.indexOf(String(active.id));
    const to = itemKeys.indexOf(String(over.id));

    if (from < 0 || to < 0) {
      return;
    }

    handleMove(from, to);
  };

  const handleDragCancel = () => {
    setActiveKey(null);
  };

  return (
    <DndContext
      accessibility={accessibility}
      collisionDetection={closestCenter}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
      onDragStart={handleDragStart}
      sensors={sensors}
    >
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      >
        <DialogContent
          className="flex max-h-[90dvh] flex-col gap-4 sm:max-w-2xl"
          showCloseButton={false}
        >
          <DialogHeader>
            <DialogTitle>{t("home.widgets.playlist.editorTitle")}</DialogTitle>
            <DialogDescription>
              {t("home.widgets.playlist.editorDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              className="border-dashed"
              disabled={isFull || locked}
              onClick={() => void handleAdd()}
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus />
              {t("home.widgets.playlist.addTracks")}
            </Button>
            <span className="text-xs text-muted-foreground">
              {t("home.widgets.playlist.trackCount", { count: tracks.length })}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pr-1 pb-1">
            {tracks.length === 0 ? (
              <p className="flex min-h-24 items-center justify-center px-3 text-center text-xs text-muted-foreground">
                {t("home.widgets.playlist.emptyHint")}
              </p>
            ) : (
              <SortableContext
                items={itemKeys}
                strategy={verticalListSortingStrategy}
              >
                <ul className="flex flex-col gap-2">
                  {tracks.map((track, position) => (
                    <SortablePlaylistRow
                      id={itemKeys[position] ?? `${track.uri}#${position}`}
                      key={itemKeys[position] ?? `${track.uri}#${position}`}
                      locked={locked}
                      onPickCover={() => void handlePickCover(position)}
                      onRemove={() => handleRemove(position)}
                      onUpdate={(patch) => handleUpdate(position, patch)}
                      position={position}
                      reducedMotion={reducedMotion}
                      track={track}
                    />
                  ))}
                </ul>
              </SortableContext>
            )}
          </div>

          {!premium && tracks.length >= FREE_PLAYLIST_TRACKS ? (
            <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              <Lock aria-hidden className="size-3" />
              {t("home.widgets.playlist.freeCapNote")}
              <Link
                className="font-medium text-primary underline-offset-2 hover:underline"
                href="/premium"
              >
                {t("home.widgets.common.upgrade")}
              </Link>
            </p>
          ) : null}

          <DialogFooter>
            <Button onClick={onClose} type="button">
              {t("home.widgets.playlist.done")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
        {activeTrack ? (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-popover px-2 py-1.5 shadow-2xl ring-2 ring-primary">
            <GripVertical className="size-4 text-muted-foreground" />
            <span className="size-10 shrink-0 overflow-hidden rounded-lg border border-border">
              <MusicCover
                className="h-full w-full"
                iconClassName="size-4 text-muted-foreground"
                uri={activeTrack.cover}
              />
            </span>
            <span className="line-clamp-1 text-sm font-medium text-foreground">
              {activeTrack.title?.trim() || t("home.widgets.playlist.untitled")}
            </span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
