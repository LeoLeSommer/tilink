"use client";

import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { WidgetOverlayProps } from "@/features/home/widgets/definition";
import { SHOP_MAX_PRODUCTS } from "@/features/home/widgets/shop/price";
import ShopProductRow from "@/features/home/widgets/shop/ShopProductRow";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

export default function ShopOverlay({
  widget,
  onChange,
  onClose,
}: WidgetOverlayProps<ShopWidgetData>) {
  const { t } = useTranslation();
  const isFull = widget.products.length >= SHOP_MAX_PRODUCTS;

  const handleAdd = () => {
    if (isFull) {
      return;
    }

    onChange({
      ...widget,
      products: [
        ...widget.products,
        { title: "", priceCents: 0, url: "", soldOut: false },
      ],
    });
  };

  const handleChange = (index: number, product: ShopProduct) => {
    onChange({
      ...widget,
      products: widget.products.map((current, productIndex) =>
        productIndex === index ? product : current,
      ),
    });
  };

  const handleRemove = (index: number) => {
    onChange({
      ...widget,
      products: widget.products.filter(
        (_, productIndex) => productIndex !== index,
      ),
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("home.widgets.shop.editorTitle")}</DialogTitle>
          <DialogDescription>
            {t("home.widgets.shop.editorDescription")}
          </DialogDescription>
        </DialogHeader>

        {widget.products.length === 0 ? (
          <p className="flex min-h-24 items-center justify-center px-3 text-center text-xs text-muted-foreground">
            {t("home.widgets.shop.emptyHint")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {widget.products.map((product, index) => (
              <ShopProductRow
                key={index}
                onChange={(next) => handleChange(index, next)}
                onRemove={() => handleRemove(index)}
                product={product}
              />
            ))}
          </ul>
        )}

        <Button
          className="w-full border-dashed"
          disabled={isFull}
          onClick={handleAdd}
          type="button"
          variant="outline"
        >
          <Plus />
          {t("home.widgets.shop.addProduct")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
