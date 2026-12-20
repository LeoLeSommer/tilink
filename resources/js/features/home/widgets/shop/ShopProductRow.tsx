"use client";

import { ImagePlus, ShoppingBag, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  formatPriceCentsToEuros,
  parsePriceToCents,
  SHOP_MAX_TITLE,
} from "@/features/home/widgets/shop/price";
import { pickShopImageAsync } from "@/features/home/widgets/shop/picker";
import type { ShopProduct } from "@/features/home/widgets/shop/types";
import { getShopProductDraftErrors } from "@/features/home/widgets/shop/validation";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type ShopProductRowProps = {
  product: ShopProduct;
  onChange: (product: ShopProduct) => void;
  onRemove: () => void;
};

function ShopProductPhoto({
  image,
  label,
  onPick,
}: {
  image?: string;
  label: string;
  onPick: () => void;
}) {
  const { t } = useTranslation();
  const { url } = useMediaUrl(image);

  return (
    <button
      aria-label={label}
      className="flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted text-muted-foreground transition hover:border-primary/40 hover:text-foreground active:scale-[0.98]"
      onClick={onPick}
      title={t("home.widgets.shop.productImage")}
      type="button"
    >
      {url !== "" ? (
        <img
          alt=""
          className="h-full w-full object-cover"
          draggable={false}
          src={url}
        />
      ) : (
        <ImagePlus aria-hidden className="size-5" />
      )}
    </button>
  );
}

export default function ShopProductRow({
  product,
  onChange,
  onRemove,
}: ShopProductRowProps) {
  const { t } = useTranslation();
  const [priceText, setPriceText] = useState(() =>
    formatPriceCentsToEuros(product.priceCents),
  );
  const titleErrorId = useId();
  const urlErrorId = useId();
  const errors = getShopProductDraftErrors(product);
  const titleInvalid = errors.title !== null;
  const urlInvalid = errors.url !== null;

  const handlePick = async () => {
    try {
      const uri = await pickShopImageAsync();

      if (uri !== null) {
        onChange({ ...product, image: uri });
      }
    } catch {
      // Keep the current image when the picker cannot open.
    }
  };

  return (
    <li className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
      <ShopProductPhoto
        image={product.image}
        label={t("home.widgets.shop.chooseImage")}
        onPick={() => void handlePick()}
      />
      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <Input
            aria-describedby={
              errors.title === "required" ? titleErrorId : undefined
            }
            aria-invalid={titleInvalid ? true : undefined}
            aria-label={t("home.widgets.shop.productTitle")}
            maxLength={SHOP_MAX_TITLE}
            onChange={(event) =>
              onChange({ ...product, title: event.target.value })
            }
            placeholder={t("home.widgets.shop.productTitle")}
            type="text"
            value={product.title}
          />
          {errors.title === "required" ? (
            <p className="text-xs text-destructive" id={titleErrorId}>
              {t("home.widgets.shop.productTitleRequired")}
            </p>
          ) : null}
        </div>
        <Input
          aria-label={t("home.widgets.shop.productPrice")}
          inputMode="decimal"
          onBlur={() => {
            if (parsePriceToCents(priceText) === null) {
              setPriceText(formatPriceCentsToEuros(product.priceCents));
            }
          }}
          onChange={(event) => {
            setPriceText(event.target.value);
            const priceCents = parsePriceToCents(event.target.value);

            if (priceCents !== null) {
              onChange({ ...product, priceCents });
            }
          }}
          placeholder={t("home.widgets.shop.productPrice")}
          type="text"
          value={priceText}
        />
        <div className="flex flex-col gap-1">
          <Input
            aria-describedby={urlInvalid ? urlErrorId : undefined}
            aria-invalid={urlInvalid ? true : undefined}
            aria-label={t("home.widgets.shop.productUrl")}
            autoCapitalize="off"
            autoCorrect="off"
            inputMode="url"
            onChange={(event) =>
              onChange({ ...product, url: event.target.value })
            }
            placeholder={t("home.widgets.shop.productUrl")}
            spellCheck={false}
            type="url"
            value={product.url}
          />
          {urlInvalid ? (
            <p className="text-xs text-destructive" id={urlErrorId}>
              {t("home.widgets.shop.productUrlInvalid")}
            </p>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-2 sm:col-span-2">
          <Button
            aria-pressed={product.soldOut}
            className={
              product.soldOut
                ? "bg-destructive/10 text-destructive hover:bg-destructive/15"
                : undefined
            }
            onClick={() => onChange({ ...product, soldOut: !product.soldOut })}
            size="sm"
            type="button"
            variant="ghost"
          >
            <ShoppingBag aria-hidden />
            {t("home.widgets.shop.soldOut")}
          </Button>
          <Button
            aria-label={t("home.widgets.shop.removeProduct")}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onRemove}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
    </li>
  );
}
