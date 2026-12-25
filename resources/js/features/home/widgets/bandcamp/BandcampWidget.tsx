"use client";

import { Disc3 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { getBandcampBackgroundColor } from "@/features/home/widgets/bandcamp/bandcamp";
import type { BandcampWidgetData } from "@/features/home/widgets/bandcamp/types";
import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import useTheme from "@/shared/hooks/useTheme";

import BandcampEmbed from "./BandcampEmbed";

const WIDE_EMBED_HEIGHT = 120;

export type BandcampWidgetProps = WidgetBodyProps<BandcampWidgetData>;

export default function BandcampWidget({
  widget,
  size,
  editing,
}: BandcampWidgetProps) {
  const { t } = useTranslation();
  const { mode } = useTheme();
  const surfaceColor = getBandcampBackgroundColor(mode);

  if (widget.itemId === "") {
    const isInvalid = editing && widget.url !== "";

    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 bg-muted px-3 text-center">
        <Disc3 className="size-6 text-muted-foreground" strokeWidth={1.8} />
        <span className="text-sm font-semibold text-muted-foreground">
          {isInvalid
            ? t("home.widgets.bandcamp.invalid")
            : t("home.widgets.bandcamp.empty")}
        </span>
        <span className="text-xs text-muted-foreground">
          {isInvalid
            ? t("home.widgets.bandcamp.invalidHint")
            : t("home.widgets.bandcamp.emptyHint")}
        </span>
      </div>
    );
  }

  if (size === "4x2") {
    return (
      <div
        aria-hidden={editing ? true : undefined}
        className={`flex h-full w-full items-center justify-center overflow-hidden ${
          editing ? "pointer-events-none" : ""
        }`}
        inert={editing ? true : undefined}
        style={{ backgroundColor: surfaceColor }}
      >
        <div
          className="relative max-h-full w-full"
          style={{ height: WIDE_EMBED_HEIGHT }}
        >
          <BandcampEmbed
            itemId={widget.itemId}
            itemType={widget.itemType}
            size={size}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ boxShadow: `inset 0 0 0 1px ${surfaceColor}` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden={editing ? true : undefined}
      className={`flex-1 ${editing ? "pointer-events-none" : ""}`}
      inert={editing ? true : undefined}
    >
      <BandcampEmbed
        itemId={widget.itemId}
        itemType={widget.itemType}
        size={size}
      />
    </div>
  );
}
