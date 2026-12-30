"use client";

import { Link } from "@inertiajs/react";
import { Lock, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { WidgetToolbarActionsProps } from "@/features/home/widgets/definition";
import { FREE_PLAYLIST_TRACKS } from "@/features/home/widgets/playlist/playlist";
import type { PlaylistWidgetData } from "@/features/home/widgets/playlist/types";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";
import usePremium from "@/shared/hooks/usePremium";

export default function PlaylistToolbarActions({
  widget,
  onOpenOverlay,
}: WidgetToolbarActionsProps<PlaylistWidgetData>) {
  const { t } = useTranslation();
  const premium = usePremium();
  const locked = !premium && widget.tracks.length > FREE_PLAYLIST_TRACKS;

  return (
    <>
      <Separator className="mx-1 h-6" orientation="vertical" />
      <div
        className={`flex flex-1 items-center gap-1 ${
          locked ? "justify-between" : "justify-end"
        }`}
      >
        {locked ? (
          <Link
            className="flex shrink-0 items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
            href="/premium"
          >
            <Lock aria-hidden className="size-3" />
            {t("home.widgets.common.premiumLabel")}
          </Link>
        ) : null}
        <Button
          aria-label={t("home.widgets.playlist.editPlaylist")}
          disabled={locked}
          onClick={onOpenOverlay}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Pencil />
        </Button>
      </div>
    </>
  );
}
