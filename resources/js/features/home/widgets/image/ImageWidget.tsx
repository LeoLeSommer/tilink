"use client";

import { CircleAlert, Image as ImageIcon, Upload } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import ImageCropDialog from "@/features/home/components/ImageCropDialog";
import { MAX_ALT_LENGTH } from "@/features/home/helpers/altText";
import {
  clamp,
  getCoverSize,
  getPanLimit,
} from "@/features/home/helpers/imageCrop";
import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import { pickImageAsync } from "@/features/home/widgets/image/imagePicker";
import type { ImageWidgetData } from "@/features/home/widgets/image/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Skeleton } from "@/shared/components/ui/skeleton";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type ImageWidgetProps = WidgetBodyProps<ImageWidgetData>;

export default function ImageWidget({
  widget,
  editing,
  contentWidth,
  contentHeight,
  onChange,
  onFocus,
}: ImageWidgetProps) {
  const { t } = useTranslation();
  const { url, loading } = useMediaUrl(widget.uri);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const [pendingUri, setPendingUri] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const frameWidth = Math.max(0, contentWidth);
  const frameHeight = Math.max(0, contentHeight);
  const frameAspectRatio = frameHeight > 0 ? frameWidth / frameHeight : 1;
  const aspectRatio = widget.aspectRatio > 0 ? widget.aspectRatio : 1;
  const cover = getCoverSize(aspectRatio, frameWidth, frameHeight);
  const scale = Math.max(1, widget.scale);
  const limitX = getPanLimit(cover.width, frameWidth, scale);
  const limitY = getPanLimit(cover.height, frameHeight, scale);
  const offsetX = clamp(widget.offsetX * frameWidth, -limitX, limitX);
  const offsetY = clamp(widget.offsetY * frameHeight, -limitY, limitY);
  const hasImage = url !== "" && errorUrl !== url;
  const altText = widget.alt?.trim() ?? "";
  const openLabel =
    altText === ""
      ? t("home.widgets.image.open")
      : `${t("home.widgets.image.open")}: ${altText}`;

  const handlePick = async () => {
    try {
      const image = await pickImageAsync();

      if (image) {
        setPendingUri(image.uri);
      }
    } catch {
      // Keep the current image when the picker cannot open.
    }
  };

  const imageElement = (
    <img
      alt=""
      className="absolute max-w-none"
      draggable={false}
      onError={() => setErrorUrl(url)}
      src={url}
      style={{
        left: (frameWidth - cover.width) / 2,
        top: (frameHeight - cover.height) / 2,
        width: cover.width,
        height: cover.height,
        transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
      }}
    />
  );

  const editAffordance = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-200 group-hover/image:bg-black/35 group-focus-visible/image:bg-black/35"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <Upload
          className="size-7 text-white opacity-0 transition-opacity duration-200 group-hover/image:opacity-100 group-focus-visible/image:opacity-100"
          strokeWidth={1.8}
        />
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md"
      >
        <Upload className="size-4" />
      </span>
    </>
  );

  const emptyBody = (
    <>
      <ImageIcon className="size-7 text-surface-foreground" strokeWidth={1.8} />
      <span className="flex flex-col items-center gap-0.5">
        <span className="text-sm font-semibold text-foreground">
          {t("home.widgets.image.empty")}
        </span>
        <span className="text-center text-xs text-muted-foreground">
          {t("home.widgets.image.emptyHint")}
        </span>
      </span>
    </>
  );

  const errorBody = (
    <>
      <CircleAlert className="size-6" strokeWidth={1.8} />
      <span className="text-center text-xs font-medium">
        {t("home.widgets.image.error")}
      </span>
      {editing ? (
        <span className="text-center text-xs">
          {t("home.widgets.image.emptyHint")}
        </span>
      ) : null}
    </>
  );

  let content: ReactNode;

  if (widget.uri === "") {
    content = editing ? (
      <button
        aria-label={t("home.widgets.image.pick")}
        className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 px-3 select-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none [-webkit-touch-callout:none]"
        data-grid-drag=""
        onClick={() => void handlePick()}
        onFocus={onFocus}
        type="button"
      >
        {emptyBody}
      </button>
    ) : (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-3">
        {emptyBody}
      </div>
    );
  } else if (hasImage) {
    content = editing ? (
      <button
        aria-label={t("home.widgets.image.replace")}
        className="group/image absolute inset-0 cursor-pointer select-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none [-webkit-touch-callout:none]"
        data-grid-drag=""
        onClick={() => void handlePick()}
        onFocus={onFocus}
        type="button"
      >
        {imageElement}
        {editAffordance}
      </button>
    ) : (
      <button
        aria-label={openLabel}
        className="absolute inset-0 cursor-zoom-in focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
        onClick={() => setViewerOpen(true)}
        type="button"
      >
        {imageElement}
      </button>
    );
  } else if (loading) {
    content = <Skeleton className="h-full w-full rounded-none" />;
  } else {
    content = editing ? (
      <button
        aria-label={t("home.widgets.image.replace")}
        className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 px-3 text-muted-foreground select-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none [-webkit-touch-callout:none]"
        data-grid-drag=""
        onClick={() => void handlePick()}
        onFocus={onFocus}
        type="button"
      >
        {errorBody}
      </button>
    ) : (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-3 text-muted-foreground">
        {errorBody}
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 overflow-hidden bg-muted">
      {content}

      {editing && widget.uri !== "" ? (
        <input
          aria-label={t("home.widgets.image.altLabel")}
          className="absolute inset-x-2 bottom-2 z-20 h-8 rounded-lg border border-border bg-card/95 px-2 text-xs text-card-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          maxLength={MAX_ALT_LENGTH}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => onChange({ ...widget, alt: event.target.value })}
          onFocus={onFocus}
          placeholder={t("home.widgets.image.altPlaceholder")}
          type="text"
          value={widget.alt ?? ""}
        />
      ) : null}

      {editing && pendingUri ? (
        <ImageCropDialog
          key={pendingUri}
          description={t("home.imageCropHint")}
          frameAspectRatio={frameAspectRatio}
          onApply={(crop) => {
            onChange({ ...widget, uri: pendingUri, ...crop });
            setPendingUri(null);
          }}
          onCancel={() => setPendingUri(null)}
          shape="rounded"
          title={t("home.widgets.image.editorTitle")}
          uri={pendingUri}
        />
      ) : null}

      <Dialog open={!editing && viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent className="w-auto max-w-[92vw] bg-transparent p-0 ring-0 sm:max-w-none">
          <DialogTitle className="sr-only">
            {t("home.widgets.image.viewerLabel")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("home.widgets.image.viewerLabel")}
          </DialogDescription>
          <img
            alt={altText || t("home.widgets.image.viewerLabel")}
            className="max-h-[85dvh] max-w-[92vw] rounded-xl object-contain"
            src={url}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
