"use client";

import { Captions, Repeat, Video } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetToolbarActionsProps } from "@/features/home/widgets/definition";
import type { VideoWidgetData } from "@/features/home/widgets/video/types";
import { pickVideoAsync } from "@/features/home/widgets/video/videoPicker";
import { pickFile } from "@/lib/dom/pickFile";
import { saveMedia } from "@/lib/storage/mediaStore";
import { Button } from "@/shared/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/ui/popover";
import { Separator } from "@/shared/components/ui/separator";
import usePremium from "@/shared/hooks/usePremium";

export default function VideoToolbarActions({
  widget,
  onChange,
}: WidgetToolbarActionsProps<VideoWidgetData>) {
  const { t } = useTranslation();
  const premium = usePremium();
  const [captionsOpen, setCaptionsOpen] = useState(false);
  const [captionsError, setCaptionsError] = useState(false);

  const handlePick = async () => {
    if (!premium) {
      return;
    }

    try {
      const video = await pickVideoAsync();

      if (video) {
        onChange({ ...widget, uri: video.uri });
      }
    } catch {
      // Keep the empty state when the picker cannot open.
    }
  };

  const handlePickCaptions = async () => {
    setCaptionsError(false);

    try {
      const file = await pickFile("text/vtt,.vtt");

      if (!file) {
        return;
      }

      const uri = await saveMedia(file);

      if (uri !== "") {
        onChange({ ...widget, captions: uri });
        setCaptionsOpen(false);
      } else {
        setCaptionsError(true);
      }
    } catch {
      // Keep the current subtitles when the picker cannot open.
    }
  };

  const handleCaptionsOpenChange = (open: boolean) => {
    setCaptionsError(false);
    setCaptionsOpen(open);
  };

  return (
    <>
      <Separator className="mx-1 h-6" orientation="vertical" />
      <div className="flex flex-1 items-center justify-end gap-1">
        <Button
          aria-label={t("home.widgets.video.loop")}
          aria-pressed={widget.loop ?? false}
          className={
            (widget.loop ?? false) ? "bg-muted text-foreground" : undefined
          }
          disabled={!premium || widget.uri === ""}
          onClick={() => onChange({ ...widget, loop: !(widget.loop ?? false) })}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Repeat />
        </Button>
        <Popover open={captionsOpen} onOpenChange={handleCaptionsOpenChange}>
          <PopoverTrigger
            render={
              <Button
                aria-label={t("home.widgets.video.captions")}
                className={
                  widget.captions ? "bg-muted text-foreground" : undefined
                }
                disabled={!premium || widget.uri === ""}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <Captions />
              </Button>
            }
          />
          <PopoverContent align="end" className="flex w-64 flex-col gap-2 p-2">
            <p className="text-sm font-medium">
              {t("home.widgets.video.captionsTitle")}
            </p>
            <p className="text-xs text-muted-foreground">
              {widget.captions
                ? t("home.widgets.video.captionsAttached")
                : t("home.widgets.video.captionsMissing")}
            </p>
            <Button
              onClick={() => void handlePickCaptions()}
              size="sm"
              type="button"
            >
              {t("home.widgets.video.captionsChoose")}
            </Button>
            {captionsError ? (
              <p className="text-xs leading-4 text-destructive" role="alert">
                {t("home.widgets.video.captionsUploadError")}
              </p>
            ) : null}
            {widget.captions ? (
              <Button
                onClick={() => {
                  onChange({ ...widget, captions: undefined });
                  handleCaptionsOpenChange(false);
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("home.widgets.video.captionsRemove")}
              </Button>
            ) : null}
          </PopoverContent>
        </Popover>
        <Button
          aria-label={
            widget.uri === ""
              ? t("home.widgets.video.pick")
              : t("home.widgets.video.replace")
          }
          disabled={!premium}
          onClick={() => void handlePick()}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Video />
        </Button>
      </div>
    </>
  );
}
