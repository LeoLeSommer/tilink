"use client";

import { AudioLines } from "lucide-react";
import { useTranslation } from "react-i18next";

import { getDeezerItem } from "@/features/home/widgets/deezer/deezer";
import type { DeezerWidgetData } from "@/features/home/widgets/deezer/types";
import type { WidgetBodyProps } from "@/features/home/widgets/definition";

import DeezerEmbed from "./DeezerEmbed";

export type DeezerWidgetProps = WidgetBodyProps<DeezerWidgetData>;

export default function DeezerWidget({ widget, editing }: DeezerWidgetProps) {
  const { t } = useTranslation();
  const item = getDeezerItem(widget.url);

  if (!item) {
    if (editing) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-muted px-3 text-center">
          <AudioLines
            className="size-6 text-muted-foreground"
            strokeWidth={1.8}
          />
          <span className="text-xs text-muted-foreground">
            {widget.url === ""
              ? t("home.widgets.deezer.emptyHint")
              : t("home.widgets.deezer.invalid")}
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-muted px-2 text-center">
        <span className="text-sm font-semibold text-muted-foreground">
          {t("home.widgets.deezer.empty")}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("home.widgets.deezer.emptyHint")}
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
      <DeezerEmbed item={item} key={`${item.type}-${item.id}`} />
    </div>
  );
}
