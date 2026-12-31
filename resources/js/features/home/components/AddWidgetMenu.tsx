"use client";

import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { WidgetType } from "@/features/home/widgets/types";
import { Button } from "@/shared/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import WidgetCatalogList from "./WidgetCatalogList";

export type AddWidgetMenuProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (type: WidgetType) => void;
  onSuggest?: () => void;
};

export default function AddWidgetMenu({
  visible,
  onClose,
  onSelect,
  onSuggest,
}: AddWidgetMenuProps) {
  const { t } = useTranslation();
  const restoreTriggerFocus = () => {
    if (typeof window === "undefined") {
      return;
    }

    window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>("[data-add-widget-trigger]")?.focus();
    });
  };

  return (
    <Sheet
      open={visible}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          restoreTriggerFocus();
        }
      }}
    >
      <SheetContent
        className="max-h-[85dvh] gap-0 overflow-hidden rounded-t-3xl p-0 shadow-2xl data-[side=bottom]:border-t-0"
        showCloseButton={false}
        side="bottom"
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/30"
        />

        <SheetHeader className="flex-row items-center justify-between gap-3 px-5 pb-2 pt-2">
          <SheetTitle className="text-lg font-semibold">
            {t("home.widgets.common.addWidget")}
          </SheetTitle>

          <SheetClose
            aria-label={t("home.widgets.common.addWidgetClose")}
            render={<Button size="icon-sm" type="button" variant="ghost" />}
          >
            <X aria-hidden="true" />
          </SheetClose>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-2 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          <WidgetCatalogList
            onSelect={(type) => {
              onSelect(type);
              onClose();
            }}
            onSuggest={
              onSuggest
                ? () => {
                    onSuggest();
                    onClose();
                  }
                : undefined
            }
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
