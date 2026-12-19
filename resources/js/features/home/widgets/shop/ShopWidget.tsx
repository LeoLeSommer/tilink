"use client";

import { cn } from "cn";
import { ShoppingBag } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import { formatPriceCents } from "@/features/home/widgets/shop/price";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type ShopWidgetProps = WidgetBodyProps<ShopWidgetData>;

function ShopProductImage({ alt, image }: { alt: string; image?: string }) {
  const { url } = useMediaUrl(image);

  if (url === "") {
    return (
      <span className="flex aspect-square w-full items-center justify-center bg-muted text-muted-foreground">
        <ShoppingBag aria-hidden className="size-6" strokeWidth={1.6} />
      </span>
    );
  }

  return (
    <img
      alt={alt}
      className="aspect-square w-full object-cover"
      draggable={false}
      src={url}
    />
  );
}

function ShopProductTile({
  editing,
  onEdit,
  onFocus,
  product,
}: {
  editing: boolean;
  onEdit?: () => void;
  onFocus?: () => void;
  product: ShopProduct;
}) {
  const { t, i18n } = useTranslation();
  const price = formatPriceCents(product.priceCents, i18n.language);
  const tile = (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card text-left",
        product.soldOut && "opacity-60 grayscale",
      )}
    >
      <div className="relative w-full overflow-hidden">
        <ShopProductImage alt={product.title} image={product.image} />
        {product.soldOut ? (
          <span className="absolute inset-x-0 top-2 flex justify-center">
            <span className="rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              {t("home.widgets.shop.soldOutBadge")}
            </span>
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 p-2">
        <span className="line-clamp-2 text-xs font-semibold text-foreground">
          {product.title}
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          {price}
        </span>
      </div>
    </div>
  );

  if (editing) {
    return onEdit ? (
      <button
        aria-label={t("home.widgets.shop.editProducts")}
        className="block h-full w-full cursor-pointer select-none rounded-xl text-left focus-visible:outline-none [-webkit-touch-callout:none]"
        data-grid-drag=""
        onClick={onEdit}
        onFocus={onFocus}
        type="button"
      >
        {tile}
      </button>
    ) : (
      tile
    );
  }

  if (product.soldOut) {
    return tile;
  }

  return (
    <a
      className="block h-full w-full transition active:opacity-60"
      href={product.url}
      onFocus={onFocus}
      rel="noopener noreferrer"
      target="_blank"
    >
      {tile}
    </a>
  );
}

export default function ShopWidget({
  widget,
  size,
  editing,
  onFocus,
  onOpenOverlay,
}: ShopWidgetProps) {
  const { t } = useTranslation();
  const products = widget.products;
  const emptyBody = (
    <>
      <ShoppingBag
        className="size-7 text-surface-foreground"
        strokeWidth={1.8}
      />
      <span className="flex flex-col items-center gap-0.5">
        <span className="text-sm font-semibold text-foreground">
          {t("home.widgets.shop.empty")}
        </span>
        <span className="text-center text-xs text-muted-foreground">
          {t("home.widgets.shop.emptyHint")}
        </span>
      </span>
    </>
  );

  let content: ReactNode;

  if (products.length === 0) {
    content = editing ? (
      <button
        aria-label={t("home.widgets.shop.addProduct")}
        className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 px-3 select-none focus-visible:outline-none [-webkit-touch-callout:none]"
        data-grid-drag=""
        onClick={() => onOpenOverlay?.()}
        onFocus={onFocus}
        type="button"
      >
        {emptyBody}
      </button>
    ) : (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-3">
        {emptyBody}
      </div>
    );
  } else {
    content = (
      <div
        className={cn(
          "grid w-full grid-cols-2 content-start gap-2 overflow-y-auto p-2",
          size === "2x4" && "grid-cols-1",
          (size === "4x2" || size === "4x4") && "grid-cols-4",
        )}
      >
        {products.map((product, index) => (
          <ShopProductTile
            editing={editing}
            key={`${product.url}-${product.title}-${index}`}
            onEdit={onOpenOverlay}
            onFocus={onFocus}
            product={product}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 overflow-hidden bg-muted/40">
      {content}
    </div>
  );
}
