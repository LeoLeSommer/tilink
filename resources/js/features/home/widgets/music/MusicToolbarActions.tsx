"use client";

import { Upload } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { WidgetToolbarActionsProps } from "@/features/home/widgets/definition";
import MusicDetailsDialog from "@/features/home/widgets/music/MusicDetailsDialog";
import { pickMusicAsync } from "@/features/home/widgets/music/picker";
import type { MusicWidgetData } from "@/features/home/widgets/music/types";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";

export default function MusicToolbarActions({
  widget,
  onChange,
}: WidgetToolbarActionsProps<MusicWidgetData>) {
  const { t } = useTranslation();

  const handlePick = async () => {
    try {
      const track = await pickMusicAsync();

      if (!track) {
        return;
      }

      const next: MusicWidgetData = { ...widget, uri: track.uri };

      if ((next.title ?? "").trim() === "" && track.title !== "") {
        next.title = track.title;
      }

      onChange(next);
    } catch {
      // Keep the current track when the picker cannot open.
    }
  };

  return (
    <>
      <Separator className="mx-1 h-6" orientation="vertical" />
      <div className="flex flex-1 items-center justify-end gap-1">
        <Button
          aria-label={
            widget.uri === ""
              ? t("home.widgets.music.pick")
              : t("home.widgets.music.replace")
          }
          onClick={() => void handlePick()}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Upload />
        </Button>
        <MusicDetailsDialog onChange={onChange} widget={widget} />
      </div>
    </>
  );
}
