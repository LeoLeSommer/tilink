"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type {
  CardSize,
  GridCard as GridCardModel,
} from "@/features/home/helpers/gridLayout";
import { getWidgetDefinition } from "@/features/home/widgets/definitions";
import { GALLERY_FREE_IMAGES } from "@/features/home/widgets/gallery/carousel";
import { FREE_PLAYLIST_TRACKS } from "@/features/home/widgets/playlist/playlist";
import type { HomeWidget } from "@/features/home/widgets/types";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/shared/components/ui/toggle-group";
import usePremium from "@/shared/hooks/usePremium";

export const TOOLBAR_HEIGHT = 48;

export type WidgetToolbarProps = {
  card: GridCardModel;
  widget: HomeWidget;
  x: number;
  y: number;
  width: number;
  onResize: (size: CardSize) => void;
  onChange: (widget: HomeWidget) => void;
  onRequestFocusUrl: () => void;
  onOpenOverlay: () => void;
  onPressDelete: () => void;
};

export default function WidgetToolbar({
  card,
  widget,
  x,
  y,
  width,
  onResize,
  onChange,
  onRequestFocusUrl,
  onOpenOverlay,
  onPressDelete,
}: WidgetToolbarProps) {
  const { t } = useTranslation();
  const premium = usePremium();
  const definition = getWidgetDefinition(widget);
  const locked =
    !premium &&
    (widget.type === "video" ||
      (widget.type === "gallery" &&
        widget.images.length > GALLERY_FREE_IMAGES) ||
      (widget.type === "playlist" &&
        widget.tracks.length > FREE_PLAYLIST_TRACKS));
  const hideSizes = locked && widget.type === "playlist";
  const [isUrlEditorOpen, setIsUrlEditorOpen] = useState(
    definition.autoOpenUrlEditor?.(widget, card.size) ?? false,
  );
  const UrlEditor = definition.UrlEditor;
  const ToolbarActions = definition.ToolbarActions;

  return (
    <div
      className="chrome-neutral absolute z-50 flex h-12 items-center gap-1 rounded-2xl border border-border bg-card px-2 shadow-lg"
      style={{ left: x, top: y, width }}
    >
      {UrlEditor && isUrlEditorOpen ? (
        <UrlEditor
          onChange={onChange}
          onClose={() => setIsUrlEditorOpen(false)}
          widget={widget}
        />
      ) : (
        <>
          {hideSizes ? null : (
            <ToggleGroup
              className="shrink-0"
              disabled={locked}
              onValueChange={(values) => {
                const [next] = values;

                if (next) {
                  onResize(next as CardSize);
                }
              }}
              size="sm"
              value={[card.size]}
              variant="outline"
            >
              {definition.sizes.map((size) => {
                const sizeLabel = size.replace("x", " × ");

                return (
                  <ToggleGroupItem
                    key={size}
                    aria-label={t("home.widgets.common.setWidgetSize", {
                      size: sizeLabel,
                    })}
                    className="h-8 w-10 px-0 text-xs"
                    value={size}
                  >
                    {size.replace("x", "×")}
                  </ToggleGroupItem>
                );
              })}
            </ToggleGroup>
          )}

          {ToolbarActions ? (
            <ToolbarActions
              onChange={onChange}
              onOpenOverlay={onOpenOverlay}
              onOpenUrlEditor={() => setIsUrlEditorOpen(true)}
              onRequestFocusUrl={onRequestFocusUrl}
              size={card.size}
              widget={widget}
            />
          ) : null}

          <Separator className="mx-1 h-6" orientation="vertical" />

          <Button
            aria-label={t("home.widgets.common.deleteWidget")}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onPressDelete}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <Trash2 />
          </Button>
        </>
      )}
    </div>
  );
}
