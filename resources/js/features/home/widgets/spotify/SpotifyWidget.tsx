"use client";

import { ListMusic } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import { getSpotifyItem } from "@/features/home/widgets/spotify/spotify";
import type { SpotifyWidgetData } from "@/features/home/widgets/spotify/types";

import SpotifyEmbed from "./SpotifyEmbed";

export type SpotifyWidgetProps = WidgetBodyProps<SpotifyWidgetData>;

export default function SpotifyWidget({
  widget,
  size,
  editing,
  contentWidth,
  contentHeight,
}: SpotifyWidgetProps) {
  const { t } = useTranslation();
  const item = getSpotifyItem(widget.url);

  if (!item) {
    if (editing) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-muted px-3 text-center">
          <ListMusic
            className="size-6 text-muted-foreground"
            strokeWidth={1.8}
          />
          <span className="text-xs text-muted-foreground">
            {widget.url === ""
              ? t("home.widgets.spotify.emptyHint")
              : t("home.widgets.spotify.invalid")}
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-muted px-2 text-center">
        <span className="text-sm font-semibold text-muted-foreground">
          {t("home.widgets.spotify.empty")}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("home.widgets.spotify.emptyHint")}
        </span>
      </div>
    );
  }

  return (
    <div
      aria-hidden={editing ? true : undefined}
      className={`flex-1 overflow-hidden ${editing ? "pointer-events-none" : ""}`}
      inert={editing ? true : undefined}
    >
      <SpotifyEmbed
        height={contentHeight}
        item={item}
        key={`${item.type}-${item.id}`}
        size={size}
        width={contentWidth}
      />
    </div>
  );
}
