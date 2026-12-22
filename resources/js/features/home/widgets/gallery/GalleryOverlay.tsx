"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  defaultAnimateLayoutChanges,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "cn";
import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link } from "@inertiajs/react";
import { useTranslation } from "react-i18next";

import { MAX_ALT_LENGTH } from "@/features/home/helpers/altText";
import {
  appendGalleryImages,
  GALLERY_FREE_IMAGES,
  GALLERY_MAX_IMAGES,
  moveGalleryImage,
} from "@/features/home/widgets/gallery/carousel";
import { pickGalleryImagesAsync } from "@/features/home/widgets/gallery/picker";
import type { GalleryWidgetData } from "@/features/home/widgets/gallery/types";
import type { WidgetOverlayProps } from "@/features/home/widgets/definition";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Skeleton } from "@/shared/components/ui/skeleton";
import useMediaUrl from "@/shared/hooks/useMediaUrl";
import usePremium from "@/shared/hooks/usePremium";
import useReducedMotion from "@/shared/hooks/useReducedMotion";

const REMOVE_DURATION_MS = 160;
const ENTER_STAGGER_MS = 45;
const ENTER_DURATION_MS = 520;
const SORT_DURATION_MS = 220;
const MOUSE_ACTIVATION_DISTANCE = 6;

type GalleryItem = {
  key: string;
  uri: string;
};

function GalleryThumb({ uri }: { uri: string }) {
  const { url, loading } = useMediaUrl(uri);

  if (loading || url === "") {
    return <Skeleton className="h-full w-full rounded-none" />;
  }

  return (
    <img
      alt=""
      className="h-full w-full object-cover"
      draggable={false}
      src={url}
    />
  );
}

function galleryItems(images: string[]): GalleryItem[] {
  const occurrences = new Map<string, number>();

  return images.map((uri) => {
    const occurrence = (occurrences.get(uri) ?? 0) + 1;

    occurrences.set(uri, occurrence);

    return { key: `${uri}#${occurrence}`, uri };
  });
}

type SortableGalleryItemProps = {
  item: GalleryItem;
  position: number;
  count: number;
  entering: boolean;
  locked: boolean;
  reducedMotion: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
};

function SortableGalleryItem({
  item,
  position,
  count,
  entering,
  locked,
  reducedMotion,
  onMove,
  onRemove,
}: SortableGalleryItemProps) {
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
    id: item.key,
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
    ...(entering
      ? {
          animationDelay: `${Math.min(position, 8) * ENTER_STAGGER_MS}ms`,
          animationDuration: `${ENTER_DURATION_MS}ms`,
          animationFillMode: "backwards",
        }
      : {}),
  };

  return (
    <li
      className={cn(
        "relative aspect-square w-40 shrink-0 overflow-hidden rounded-2xl bg-muted ring-2 transition-opacity duration-200 sm:w-44",
        isDragging ? "opacity-35 ring-primary/50" : "ring-transparent",
        entering && "animate__animated animate__bounceIn",
      )}
      data-gallery-dragging={isDragging ? "true" : undefined}
      data-gallery-index={position}
      data-gallery-key={item.key}
      data-gallery-slot=""
      ref={setNodeRef}
      style={style}
    >
      <div
        className={cn(
          "h-full w-full transition-transform duration-200",
          !reducedMotion && "hover:scale-[1.02]",
        )}
      >
        <GalleryThumb uri={item.uri} />
      </div>
      <span className="absolute left-2 top-2 flex min-w-6 items-center justify-center rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-white">
        {position + 1}
      </span>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/75 via-black/45 to-transparent p-1.5">
        <button
          {...attributes}
          {...listeners}
          aria-label={t("home.widgets.gallery.dragImage")}
          className="flex size-8 cursor-grab touch-none items-center justify-center rounded-lg bg-black/40 text-white transition hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none active:cursor-grabbing active:scale-95 disabled:pointer-events-none disabled:opacity-40"
          disabled={locked}
          ref={setActivatorNodeRef}
          type="button"
        >
          <GripVertical className="size-4" />
        </button>
        <div className="flex items-center gap-0.5">
          <Button
            aria-label={t("home.widgets.gallery.moveImageLeft")}
            className="text-white hover:bg-black/50 hover:text-white"
            disabled={locked || position === 0}
            onClick={() => onMove(position, position - 1)}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <ArrowLeft />
          </Button>
          <Button
            aria-label={t("home.widgets.gallery.moveImageRight")}
            className="text-white hover:bg-black/50 hover:text-white"
            disabled={locked || position === count - 1}
            onClick={() => onMove(position, position + 1)}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <ArrowRight />
          </Button>
          <Button
            aria-label={t("home.widgets.gallery.removeImage")}
            className="text-white hover:bg-black/50 hover:text-white"
            disabled={locked}
            onClick={() => onRemove(position)}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
    </li>
  );
}

export default function GalleryOverlay({
  widget,
  onChange,
  onClose,
}: WidgetOverlayProps<GalleryWidgetData>) {
  const { t } = useTranslation();
  const premium = usePremium();
  const images = widget.images;
  const maxImages = premium ? GALLERY_MAX_IMAGES : GALLERY_FREE_IMAGES;
  const locked = !premium && images.length > GALLERY_FREE_IMAGES;
  const isFull = images.length >= maxImages;
  const reducedMotion = useReducedMotion();
  const listRef = useRef<HTMLUListElement | null>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [fadeLeft, setFadeLeft] = useState(false);
  const [fadeRight, setFadeRight] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const previousCountRef = useRef(images.length);

  const items = galleryItems(images);
  const itemKeys = items.map((item) => item.key);
  const activeItem = items.find((item) => item.key === activeKey) ?? null;
  const seenKeysRef = useRef<Set<string>>(new Set());

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: MOUSE_ACTIVATION_DISTANCE },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    seenKeysRef.current = new Set(items.map((item) => item.key));
  }, [items]);

  useEffect(() => {
    if (images.length > previousCountRef.current) {
      const lastIndex = images.length - 1;
      const target = listRef.current?.querySelector<HTMLElement>(
        `[data-gallery-index="${lastIndex}"]`,
      );

      target?.scrollIntoView?.({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest",
        inline: "end",
      });
    }

    previousCountRef.current = images.length;
  }, [images.length, reducedMotion]);

  useLayoutEffect(() => {
    if (!scroller) {
      return;
    }

    const update = () => {
      setFadeLeft(scroller.scrollLeft > 1);
      setFadeRight(
        scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1,
      );
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });

    const observer = new ResizeObserver(update);

    observer.observe(scroller);

    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [images.length, scroller]);

  const handleAdd = async () => {
    if (locked || isFull) {
      return;
    }

    try {
      const picked = await pickGalleryImagesAsync();
      const next = appendGalleryImages(widget.images, picked, maxImages);

      if (next !== widget.images) {
        onChange({ ...widget, images: next });
        setAnnouncement(t("home.widgets.gallery.added"));
      }
    } catch {
      // Keep the current images when the picker cannot open.
    }
  };

  const handleRemove = (index: number) => {
    if (locked) {
      return;
    }

    const removedUri = widget.images[index];
    const commit = () => {
      const nextAlts = widget.alts ? { ...widget.alts } : undefined;

      if (nextAlts && removedUri !== undefined) {
        delete nextAlts[removedUri];
      }

      onChange({
        ...widget,
        alts:
          nextAlts && Object.keys(nextAlts).length > 0 ? nextAlts : undefined,
        images: widget.images.filter((_, imageIndex) => imageIndex !== index),
      });
      setAnnouncement(t("home.widgets.gallery.removed"));
    };

    if (reducedMotion) {
      commit();

      return;
    }

    const key = items[index]?.key;
    const node = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-gallery-key]") ??
        [],
    ).find((element) => element.dataset.galleryKey === key);

    if (!node?.animate) {
      commit();

      return;
    }

    const animation = node.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(0.85)" },
      ],
      { duration: REMOVE_DURATION_MS, easing: "ease-in", fill: "forwards" },
    );

    animation.onfinish = commit;
  };

  const handleMove = (from: number, to: number) => {
    if (locked) {
      return;
    }

    const next = moveGalleryImage(widget.images, from, to);

    if (next !== widget.images) {
      onChange({ ...widget, images: next });
      setAnnouncement(t("home.widgets.gallery.reordered"));
    }
  };

  const handleAltChange = (uri: string, value: string) => {
    const nextAlts = { ...widget.alts };

    if (value.trim() === "") {
      delete nextAlts[uri];
    } else {
      nextAlts[uri] = value;
    }

    onChange({
      ...widget,
      alts: Object.keys(nextAlts).length > 0 ? nextAlts : undefined,
    });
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

    const from = items.findIndex((item) => item.key === active.id);
    const to = items.findIndex((item) => item.key === over.id);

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
          className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
          showCloseButton={false}
        >
          <DialogHeader>
            <DialogTitle>{t("home.widgets.gallery.editorTitle")}</DialogTitle>
            <DialogDescription>
              {t("home.widgets.gallery.editorDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex min-w-0 items-center gap-3">
            <div className="relative min-w-0 flex-1">
              <div
                aria-label={t("home.widgets.gallery.editorTitle")}
                className="overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                ref={setScroller}
                role="group"
                tabIndex={0}
              >
                {images.length === 0 ? (
                  <p className="flex min-h-44 items-center justify-center px-3 text-center text-xs text-muted-foreground">
                    {t("home.widgets.gallery.emptyHint")}
                  </p>
                ) : (
                  <SortableContext
                    items={itemKeys}
                    strategy={horizontalListSortingStrategy}
                  >
                    <ul className="relative flex w-max gap-3" ref={listRef}>
                      {items.map((item, position) => (
                        <SortableGalleryItem
                          count={items.length}
                          entering={
                            !reducedMotion && !seenKeysRef.current.has(item.key)
                          }
                          item={item}
                          key={item.key}
                          locked={locked}
                          onMove={handleMove}
                          onRemove={handleRemove}
                          position={position}
                          reducedMotion={reducedMotion}
                        />
                      ))}
                    </ul>
                  </SortableContext>
                )}
              </div>
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-popover to-transparent transition-opacity duration-200",
                  fadeLeft ? "opacity-100" : "opacity-0",
                )}
              />
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-popover to-transparent transition-opacity duration-200",
                  fadeRight ? "opacity-100" : "opacity-0",
                )}
              />
            </div>

            <button
              aria-label={t("home.widgets.gallery.addImages")}
              className="flex aspect-square w-40 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-primary/25 bg-popover shadow-md transition hover:scale-[1.02] hover:border-primary/40 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-44"
              disabled={isFull || locked}
              onClick={() => void handleAdd()}
              type="button"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Plus className="size-7" strokeWidth={1.5} />
              </span>
            </button>
          </div>

          {items.length > 0 ? (
            <details className="rounded-xl border border-border p-3">
              <summary className="cursor-pointer rounded-sm text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                {t("home.widgets.gallery.descriptionsTitle")}
              </summary>
              <div className="mt-3 flex flex-col gap-2">
                {items.map((item, index) => (
                  <label
                    className="flex flex-col gap-1 text-xs text-muted-foreground"
                    key={item.key}
                  >
                    <span>
                      {t("home.widgets.gallery.altLabel", {
                        index: index + 1,
                      })}
                    </span>
                    <input
                      className="h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      maxLength={MAX_ALT_LENGTH}
                      onChange={(event) =>
                        handleAltChange(item.uri, event.target.value)
                      }
                      placeholder={t("home.widgets.gallery.altPlaceholder")}
                      type="text"
                      value={widget.alts?.[item.uri] ?? ""}
                    />
                  </label>
                ))}
              </div>
            </details>
          ) : null}

          <span aria-live="polite" className="sr-only" role="status">
            {announcement}
          </span>

          {!premium && images.length >= GALLERY_FREE_IMAGES ? (
            <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              <Lock aria-hidden className="size-3" />
              {t("home.widgets.gallery.freeCapNote")}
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
              {t("home.widgets.gallery.done")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
        {activeItem ? (
          <div className="aspect-square w-40 scale-105 rotate-[1.5deg] overflow-hidden rounded-2xl bg-muted shadow-2xl ring-2 ring-primary sm:w-44">
            <GalleryThumb uri={activeItem.uri} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
