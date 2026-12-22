"use client";

import { Loader2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  clamp,
  getCoverSize,
  getPanLimit,
} from "@/features/home/helpers/imageCrop";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const ZOOM_STEP = 0.5;
const CROP_MIN_SIZE = 160;
const CROP_MAX_SIZE = 300;
const CROP_MARGIN = 64;

type FrameSize = {
  width: number;
  height: number;
};

type WebDrag = {
  pointerId: number;
  startX: number;
  startY: number;
  startOffsetX: number;
  startOffsetY: number;
};

export type ImageCrop = {
  scale: number;
  offsetX: number;
  offsetY: number;
  aspectRatio: number;
};

export type ImageCropDialogProps = {
  uri: string;
  frameAspectRatio: number;
  shape: "circle" | "rounded";
  title: string;
  description: string;
  onCancel: () => void;
  onApply: (crop: ImageCrop) => void;
};

function getFrameSize(aspectRatio: number): FrameSize {
  if (typeof window === "undefined") {
    return { width: CROP_MAX_SIZE, height: CROP_MAX_SIZE };
  }

  const side = Math.max(
    CROP_MIN_SIZE,
    Math.min(
      window.innerWidth - CROP_MARGIN,
      window.innerHeight * 0.35,
      CROP_MAX_SIZE,
    ),
  );
  const aspect = aspectRatio > 0 ? aspectRatio : 1;

  return aspect >= 1
    ? { width: side, height: side / aspect }
    : { width: side * aspect, height: side };
}

export default function ImageCropDialog({
  uri,
  frameAspectRatio,
  shape,
  title,
  description,
  onCancel,
  onApply,
}: ImageCropDialogProps) {
  const { t } = useTranslation();
  const [frame] = useState(() => getFrameSize(frameAspectRatio));
  const { url, loading } = useMediaUrl(uri);
  const [imageError, setImageError] = useState(false);
  const [imageSize, setImageSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<WebDrag | null>(null);
  const cover = imageSize
    ? getCoverSize(
        imageSize.width / imageSize.height,
        frame.width,
        frame.height,
      )
    : { width: frame.width, height: frame.height };
  const isCircle = shape === "circle";

  useEffect(() => {
    if (!url) {
      return;
    }

    let active = true;
    const image = new Image();

    image.onload = () => {
      if (active && image.naturalWidth > 0 && image.naturalHeight > 0) {
        setImageSize({
          width: image.naturalWidth,
          height: image.naturalHeight,
        });
      }
    };
    image.onerror = () => {
      if (active) {
        setImageError(true);
      }
    };
    image.src = url;

    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [url]);

  const changeZoom = (delta: number) => {
    setScale((current) => {
      const nextScale = clamp(current + delta, MIN_SCALE, MAX_SCALE);
      const limitX = getPanLimit(cover.width, frame.width, nextScale);
      const limitY = getPanLimit(cover.height, frame.height, nextScale);

      setOffset((currentOffset) => ({
        x: clamp(currentOffset.x, -limitX, limitX),
        y: clamp(currentOffset.y, -limitY, limitY),
      }));

      return nextScale;
    });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    event.preventDefault();

    const limitX = getPanLimit(cover.width, frame.width, scale);
    const limitY = getPanLimit(cover.height, frame.height, scale);

    setOffset({
      x: clamp(
        drag.startOffsetX + (event.clientX - drag.startX),
        -limitX,
        limitX,
      ),
      y: clamp(
        drag.startOffsetY + (event.clientY - drag.startY),
        -limitY,
        limitY,
      ),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const panBy = (deltaX: number, deltaY: number) => {
    const limitX = getPanLimit(cover.width, frame.width, scale);
    const limitY = getPanLimit(cover.height, frame.height, scale);

    setOffset((current) => ({
      x: clamp(current.x + deltaX, -limitX, limitX),
      y: clamp(current.y + deltaY, -limitY, limitY),
    }));
  };

  const resetCrop = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleCropKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 32 : 12;

    switch (event.key) {
      case "ArrowLeft":
        panBy(-step, 0);
        break;
      case "ArrowRight":
        panBy(step, 0);
        break;
      case "ArrowUp":
        panBy(0, -step);
        break;
      case "ArrowDown":
        panBy(0, step);
        break;
      case "+":
      case "=":
        changeZoom(ZOOM_STEP);
        break;
      case "-":
        changeZoom(-ZOOM_STEP);
        break;
      case "Home":
      case "0":
        resetCrop();
        break;
      default:
        return;
    }

    event.preventDefault();
  };

  const handleApply = () => {
    if (imageError || !url || !imageSize) {
      return;
    }

    const nextScale = clamp(scale, MIN_SCALE, MAX_SCALE);
    const limitX = getPanLimit(cover.width, frame.width, nextScale);
    const limitY = getPanLimit(cover.height, frame.height, nextScale);

    onApply({
      scale: nextScale,
      offsetX: clamp(offset.x, -limitX, limitX) / frame.width,
      offsetY: clamp(offset.y, -limitY, limitY) / frame.height,
      aspectRatio: imageSize.width / imageSize.height,
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onCancel();
        }
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
        showCloseButton={false}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 py-2">
          <div
            aria-label={t("home.imageCropControls")}
            className={`relative touch-none select-none overflow-hidden bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ${
              isCircle ? "rounded-full" : "rounded-3xl"
            }`}
            onKeyDown={handleCropKeyDown}
            onPointerCancel={handlePointerUp}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={(event) => changeZoom(event.deltaY > 0 ? -0.2 : 0.2)}
            role="application"
            style={{ width: frame.width, height: frame.height }}
            tabIndex={0}
          >
            {loading || url === "" ? (
              <div
                aria-label={t("home.imageLoading")}
                className="flex h-full w-full items-center justify-center"
                role="status"
              >
                <Loader2 className="size-6 text-muted-foreground motion-safe:animate-spin" />
              </div>
            ) : (
              <img
                alt=""
                className="absolute max-w-none object-cover"
                draggable={false}
                onError={() => setImageError(true)}
                src={url}
                style={{
                  left: (frame.width - cover.width) / 2,
                  top: (frame.height - cover.height) / 2,
                  width: cover.width,
                  height: cover.height,
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                }}
              />
            )}

            <span
              className={`pointer-events-none absolute inset-0 ${
                isCircle
                  ? "rounded-full border-4 border-white/70"
                  : "rounded-3xl border border-white/50"
              }`}
            />

            {imageError ? (
              <span
                className="absolute inset-0 flex items-center justify-center bg-muted px-6 text-center text-xs text-muted-foreground"
                role="alert"
              >
                {t("home.imageLoadError")}
              </span>
            ) : null}
          </div>

          <span aria-live="polite" className="sr-only" role="status">
            {t("home.imageCropStatus", { zoom: Math.round(scale * 100) })}
          </span>

          <div className="flex items-center gap-1 rounded-full bg-muted px-2 py-1">
            <Button
              aria-label={t("home.imageZoomOut")}
              onClick={() => changeZoom(-ZOOM_STEP)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ZoomOut />
            </Button>
            <Button
              aria-label={t("home.imageZoomIn")}
              onClick={() => changeZoom(ZOOM_STEP)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ZoomIn />
            </Button>
            <Button
              aria-label={t("home.imageReset")}
              onClick={resetCrop}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <RotateCcw />
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onCancel} type="button" variant="outline">
            {t("home.imageCancel")}
          </Button>
          <Button
            disabled={imageError || !url || imageSize === null}
            onClick={handleApply}
            type="button"
          >
            {t("home.imageApply")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
