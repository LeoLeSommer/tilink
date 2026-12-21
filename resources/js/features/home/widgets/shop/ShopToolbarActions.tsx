"use client";

import { ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { WidgetToolbarActionsProps } from "@/features/home/widgets/definition";
import type { ShopWidgetData } from "@/features/home/widgets/shop/types";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";

export default function ShopToolbarActions({
  onOpenOverlay,
}: WidgetToolbarActionsProps<ShopWidgetData>) {
  const { t } = useTranslation();

  return (
    <>
      <Separator className="mx-1 h-6" orientation="vertical" />
      <div className="flex flex-1 items-center justify-end gap-1">
        <Button
          aria-label={t("home.widgets.shop.editProducts")}
          onClick={onOpenOverlay}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <ShoppingBag />
        </Button>
      </div>
    </>
  );
}
