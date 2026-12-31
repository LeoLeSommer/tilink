"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { Rect } from "@/features/home/helpers/gridLayout";
import type { WidgetType } from "@/features/home/widgets/types";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/ui/popover";
import SuggestionDialog from "./SuggestionDialog";
import WidgetCatalogList from "./WidgetCatalogList";

const SLOT_CLASSNAME =
  "theme-slot flex h-full w-full cursor-pointer items-center justify-center rounded-3xl border-2 border-dashed border-primary/25 bg-primary/5 transition hover:border-primary/40 hover:bg-primary/10 active:scale-[0.98]";

export type AddWidgetSlotProps = {
  rect: Rect;
  compact: boolean;
  onPressAdd: () => void;
  onSelect: (type: WidgetType) => void;
};

export default function AddWidgetSlot({
  rect,
  compact,
  onPressAdd,
  onSelect,
}: AddWidgetSlotProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasSuggestionOpenRef = useRef(suggestionOpen);
  const [placement, setPlacement] = useState<{
    side: "bottom" | "top";
    maxHeight: number | null;
  }>({ side: "bottom", maxHeight: null });

  useEffect(() => {
    if (wasSuggestionOpenRef.current && !suggestionOpen) {
      triggerRef.current?.focus();
    }

    wasSuggestionOpenRef.current = suggestionOpen;
  }, [suggestionOpen]);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const margin = 12;
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const side = spaceBelow >= spaceAbove ? "bottom" : "top";
      setPlacement({
        side,
        maxHeight: Math.max(side === "bottom" ? spaceBelow : spaceAbove, 160),
      });
    }

    setOpen(nextOpen);
  }

  const slotFace = (
    <span className="theme-slot-face flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
      <Plus className="size-8" strokeWidth={1.5} />
    </span>
  );

  return (
    <div
      className="absolute left-0 top-0 transition-[width,height,transform] duration-200 ease-out"
      style={{
        width: rect.width,
        height: rect.height,
        transform: `translate(${rect.x}px, ${rect.y}px)`,
      }}
    >
      {compact ? (
        <button
          aria-label={t("home.widgets.common.addWidget")}
          className={SLOT_CLASSNAME}
          data-add-widget-trigger=""
          onClick={onPressAdd}
          type="button"
        >
          {slotFace}
        </button>
      ) : (
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger
            render={
              <button
                ref={triggerRef}
                aria-expanded={open}
                aria-label={t("home.widgets.common.addWidget")}
                className={SLOT_CLASSNAME}
                type="button"
              >
                {slotFace}
              </button>
            }
          />
          <PopoverContent
            align="start"
            className="w-80 overflow-x-hidden overflow-y-auto overscroll-contain p-2"
            side={placement.side}
            style={{
              maxHeight: placement.maxHeight ?? "min(70dvh, 34rem)",
            }}
          >
            <WidgetCatalogList
              onSelect={(type) => {
                setOpen(false);
                onSelect(type);
              }}
              onSuggest={() => {
                setOpen(false);
                setSuggestionOpen(true);
              }}
            />
          </PopoverContent>
        </Popover>
      )}
      <SuggestionDialog
        onClose={() => setSuggestionOpen(false)}
        visible={suggestionOpen}
      />
    </div>
  );
}
