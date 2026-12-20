"use client";

import { cn } from "cn";
import { ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { formatPriceCents } from "@/features/home/widgets/shop/price";
import type { ShopProduct } from "@/features/home/widgets/shop/types";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type ShopProductVisualProps = {
  product: ShopProduct;
  muted?: boolean;
};

export function ShopProductVisual({
  product,
  muted = false,
}: ShopProductVisualProps) {
  const { url } = useMediaUrl(product.image);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [product.image]);

  const initial = product.title.trim().charAt(0).toUpperCase();
  const showImage = url !== "" && !failed;

  return (
    <div
      className={cn(
        "absolute inset-0 h-full w-full overflow-hidden",
        muted && "opacity-60 grayscale",
      )}
    >
      {showImage ? (
        <img
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
          onError={() => setFailed(true)}
          src={url}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-secondary">
          {initial === "" ? (
            <ShoppingBag
              aria-hidden
              className="size-5 text-muted-foreground"
              strokeWidth={1.6}
            />
          ) : (
            <span className="text-2xl font-semibold text-muted-foreground/70">
              {initial}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export type ShopProductTileProps = {
  product: ShopProduct;
  editing?: boolean;
};

export function ShopProductTile({
  product,
  editing = false,
}: ShopProductTileProps) {
  const { t, i18n } = useTranslation();

  return (
    <div className="relative flex h-full w-full overflow-hidden rounded-xl bg-muted">
      <ShopProductVisual
        muted={product.soldOut && !editing}
        product={product}
      />
      {product.soldOut ? (
        <span className="pointer-events-none absolute left-1.5 top-1.5 z-10 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {t("home.widgets.shop.soldOutBadge")}
        </span>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-0.5 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-2 pb-1.5 pt-4 text-white">
        <span className="line-clamp-2 text-xs font-semibold leading-tight">
          {product.title}
        </span>
        <span className="text-xs font-bold leading-tight">
          {formatPriceCents(product.priceCents, i18n.language)}
        </span>
      </div>
    </div>
  );
}
