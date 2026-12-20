"use client";

import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetOverlayProps } from "@/features/home/widgets/definition";
import { SHOP_MAX_PRODUCTS } from "@/features/home/widgets/shop/price";
import ShopProductRow from "@/features/home/widgets/shop/ShopProductRow";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";
import {
  isValidShopProduct,
  normalizeShopProduct,
} from "@/features/home/widgets/shop/validation";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

type ShopDraftRow = {
  id: number;
  product: ShopProduct;
  committed: ShopProduct | null;
};

function toDraftRows(products: ShopProduct[]): ShopDraftRow[] {
  return products.map((product, index) => ({
    id: index,
    product,
    committed: product,
  }));
}

function committedProducts(rows: ShopDraftRow[]): ShopProduct[] {
  return rows.flatMap((row) => (row.committed === null ? [] : [row.committed]));
}

export default function ShopOverlay({
  widget,
  onChange,
  onClose,
}: WidgetOverlayProps<ShopWidgetData>) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<ShopDraftRow[]>(() =>
    toDraftRows(widget.products),
  );
  const nextRowId = useRef(rows.length);
  const isFull = rows.length >= SHOP_MAX_PRODUCTS;

  const handleAdd = () => {
    if (isFull) {
      return;
    }

    const id = nextRowId.current;

    nextRowId.current += 1;
    setRows([
      ...rows,
      {
        id,
        product: { title: "", priceCents: 0, url: "", soldOut: false },
        committed: null,
      },
    ]);
  };

  const handleChange = (id: number, product: ShopProduct) => {
    const committed = isValidShopProduct(product)
      ? normalizeShopProduct(product)
      : null;
    const nextRows = rows.map((row) =>
      row.id === id
        ? { ...row, product, committed: committed ?? row.committed }
        : row,
    );

    setRows(nextRows);

    if (committed !== null) {
      onChange({ ...widget, products: committedProducts(nextRows) });
    }
  };

  const handleRemove = (id: number) => {
    const removed = rows.find((row) => row.id === id);
    const nextRows = rows.filter((row) => row.id !== id);

    setRows(nextRows);

    if (removed?.committed != null) {
      onChange({ ...widget, products: committedProducts(nextRows) });
    }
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

        {rows.length === 0 ? (
          <p className="flex min-h-24 items-center justify-center px-3 text-center text-xs text-muted-foreground">
            {t("home.widgets.shop.emptyHint")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((row) => (
              <ShopProductRow
                key={row.id}
                onChange={(next) => handleChange(row.id, next)}
                onRemove={() => handleRemove(row.id)}
                product={row.product}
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
