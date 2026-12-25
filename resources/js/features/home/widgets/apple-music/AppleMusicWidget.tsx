"use client";

import { Music2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { getAppleMusicItem } from "@/features/home/widgets/apple-music/appleMusic";
import type { AppleMusicWidgetData } from "@/features/home/widgets/apple-music/types";
import type { WidgetBodyProps } from "@/features/home/widgets/definition";

import AppleMusicEmbed from "./AppleMusicEmbed";

export type AppleMusicWidgetProps = WidgetBodyProps<AppleMusicWidgetData>;

export default function AppleMusicWidget({
  widget,
  editing,
  contentWidth,
}: AppleMusicWidgetProps) {
  const { t } = useTranslation();
  const item = getAppleMusicItem(widget.url);

  if (!item) {
    if (editing) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-muted px-3 text-center">
          <Music2 className="size-6 text-muted-foreground" strokeWidth={1.8} />
          <span className="text-xs text-muted-foreground">
            {widget.url === ""
              ? t("home.widgets.apple_music.emptyHint")
              : t("home.widgets.apple_music.invalid")}
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-muted px-2 text-center">
        <span className="text-sm font-semibold text-muted-foreground">
          {t("home.widgets.apple_music.empty")}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("home.widgets.apple_music.emptyHint")}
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
      <AppleMusicEmbed
        item={item}
        key={`${item.type}-${item.id}`}
        width={contentWidth}
      />
    </div>
  );
}
