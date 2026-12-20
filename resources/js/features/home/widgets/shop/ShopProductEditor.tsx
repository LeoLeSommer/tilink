"use client";

import { cn } from "cn";
import { Link2, ShoppingBag, Trash2, Upload, X } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  formatPriceCents,
  formatPriceCentsToEuros,
  parsePriceToCents,
  SHOP_MAX_TITLE,
} from "@/features/home/widgets/shop/price";
import { pickShopImageAsync } from "@/features/home/widgets/shop/picker";
import type { ShopProduct } from "@/features/home/widgets/shop/types";
import {
  getShopProductDraftErrors,
  isHttpUrl,
} from "@/features/home/widgets/shop/validation";
import UrlEditorField from "@/features/home/widgets/UrlEditorField";
import { Button } from "@/shared/components/ui/button";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

const STRIP_INFO_CLASS =
  "bg-gradient-to-t from-black/80 via-black/55 to-black/25 text-white";

function ShopProductImage({
  editing,
  onChange,
  product,
}: {
  editing: boolean;
  onChange?: (product: ShopProduct) => void;
  product: ShopProduct;
}) {
  const { t } = useTranslation();
  const { url } = useMediaUrl(product.image);

  const content =
    url === "" ? (
      <span className="flex h-full w-full flex-1 min-h-0 items-center justify-center bg-muted text-muted-foreground">
        <ShoppingBag aria-hidden className="size-6" strokeWidth={1.6} />
      </span>
    ) : (
      <img
        alt={product.title}
        className="h-full w-full flex-1 min-h-0 object-cover"
        draggable={false}
        src={url}
      />
    );

  if (editing && onChange) {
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
      <button
        aria-label={t("home.widgets.shop.chooseImage")}
        className="group/image relative block h-full w-full cursor-pointer overflow-hidden focus-visible:outline-none"
        data-grid-drag=""
        onClick={() => void handlePick()}
        type="button"
      >
        {content}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-200 group-hover/image:bg-black/35"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <Upload
            className="size-5 text-white opacity-0 transition-opacity duration-200 group-hover/image:opacity-100"
            strokeWidth={1.8}
          />
        </span>
        <span
          aria-hidden
          className="pointer-events-none absolute right-1.5 top-1.5 z-10 flex size-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md"
        >
          <Upload className="size-3" />
        </span>
      </button>
    );
  }

  return <div className="relative h-full w-full">{content}</div>;
}

function ShopProductPriceInput({
  className,
  onChange,
  product,
}: {
  className: string;
  onChange: (product: ShopProduct) => void;
  product: ShopProduct;
}) {
  const { t } = useTranslation();
  const [priceText, setPriceText] = useState(() =>
    formatPriceCentsToEuros(product.priceCents),
  );

  return (
    <input
      aria-label={t("home.widgets.shop.productPrice")}
      className={className}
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
  );
}

export type ShopProductTileProps = {
  product: ShopProduct;
  editing?: boolean;
  tone?: "card" | "strip";
  onChange?: (product: ShopProduct) => void;
};

export function ShopProductTile({
  product,
  editing = false,
  tone = "card",
  onChange,
}: ShopProductTileProps) {
  const { t, i18n } = useTranslation();
  const titleErrorId = useId();
  const errors = getShopProductDraftErrors(product);
  const titleInvalid = errors.title !== null;
  const strip = tone === "strip";
  const titleTone = strip ? "text-white" : "text-foreground";
  const priceTone = strip ? "text-white/80" : "text-muted-foreground";
  const fieldClass = cn(
    "w-full min-w-0 bg-transparent p-0 text-xs font-semibold outline-none focus-visible:outline-none",
    titleTone,
    strip ? "placeholder:text-white/50" : "placeholder:text-muted-foreground",
  );
  const priceInputClass = cn(
    "w-full min-w-0 bg-transparent p-0 text-xs font-medium outline-none focus-visible:outline-none",
    priceTone,
    strip ? "placeholder:text-white/50" : "placeholder:text-muted-foreground",
  );
  const canEdit = editing && onChange !== undefined;

  return (
    <div
      className={cn(
        "flex h-full w-full flex-col overflow-hidden",
        !strip && "rounded-xl border border-border bg-card text-left",
        product.soldOut && !editing && "opacity-60 grayscale",
      )}
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <ShopProductImage
          editing={canEdit}
          onChange={onChange}
          product={product}
        />
        {product.soldOut ? (
          <span className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center">
            <span className="rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              {t("home.widgets.shop.soldOutBadge")}
            </span>
          </span>
        ) : null}
      </div>
      <div
        className={cn(
          "flex shrink-0 flex-col gap-0.5 p-2",
          strip && STRIP_INFO_CLASS,
        )}
      >
        {canEdit ? (
          <>
            <input
              aria-describedby={titleInvalid ? titleErrorId : undefined}
              aria-invalid={titleInvalid ? true : undefined}
              aria-label={t("home.widgets.shop.productTitle")}
              className={fieldClass}
              maxLength={SHOP_MAX_TITLE}
              onChange={(event) =>
                onChange({ ...product, title: event.target.value })
              }
              placeholder={t("home.widgets.shop.productTitle")}
              type="text"
              value={product.title}
            />
            {titleInvalid ? (
              <p
                className={cn(
                  "text-[10px] leading-tight",
                  strip ? "text-red-300" : "text-destructive",
                )}
                id={titleErrorId}
              >
                {t("home.widgets.shop.productTitleRequired")}
              </p>
            ) : null}
            <ShopProductPriceInput
              className={priceInputClass}
              onChange={onChange}
              product={product}
            />
          </>
        ) : (
          <>
            <span
              className={cn("line-clamp-2 text-xs font-semibold", titleTone)}
            >
              {product.title}
            </span>
            <span className={cn("text-xs font-medium", priceTone)}>
              {formatPriceCents(product.priceCents, i18n.language)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export type ShopProductUrlEditorProps = {
  onChange: (product: ShopProduct) => void;
  onClose: () => void;
  product: ShopProduct;
};

export function ShopProductUrlEditor({
  onChange,
  onClose,
  product,
}: ShopProductUrlEditorProps) {
  const { t } = useTranslation();
  const errorId = useId();
  const invalid = !isHttpUrl(product.url);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <UrlEditorField
        describedBy={invalid ? errorId : undefined}
        invalid={invalid}
        label={t("home.widgets.shop.productUrl")}
        onChange={(url) => onChange({ ...product, url })}
        onValidate={() => {
          if (isHttpUrl(product.url)) {
            onClose();
          }
        }}
        placeholder={t("home.widgets.shop.productUrl")}
        validateLabel={t("home.widgets.common.validate")}
        value={product.url}
      />
      {invalid ? (
        <p className="text-[10px] leading-none text-destructive" id={errorId}>
          {t("home.widgets.shop.productUrlInvalid")}
        </p>
      ) : null}
    </div>
  );
}

export type ShopProductToolbarProps = {
  product: ShopProduct;
  onChange: (product: ShopProduct) => void;
  onRemove: () => void;
  onClose: () => void;
  className?: string;
};

export function ShopProductToolbar({
  product,
  onChange,
  onRemove,
  onClose,
  className,
}: ShopProductToolbarProps) {
  const { t } = useTranslation();
  const [isUrlEditorOpen, setIsUrlEditorOpen] = useState(false);

  return (
    <div
      className={cn("flex flex-col gap-1", className)}
      data-shop-product-toolbar=""
    >
      <div className="chrome-neutral flex h-12 items-center gap-1 rounded-2xl border border-border bg-card px-2 shadow-lg">
        {isUrlEditorOpen ? (
          <ShopProductUrlEditor
            onChange={onChange}
            onClose={() => setIsUrlEditorOpen(false)}
            product={product}
          />
        ) : (
          <>
            <Button
              aria-label={t("home.widgets.shop.productUrl")}
              onClick={() => setIsUrlEditorOpen(true)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <Link2 />
            </Button>
            <Button
              aria-label={t("home.widgets.shop.soldOut")}
              aria-pressed={product.soldOut}
              className={
                product.soldOut
                  ? "bg-destructive/10 text-destructive hover:bg-destructive/15"
                  : undefined
              }
              onClick={() =>
                onChange({ ...product, soldOut: !product.soldOut })
              }
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ShoppingBag />
            </Button>
            <div className="flex-1" />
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
            <Button
              aria-label={t("home.widgets.shop.closeProductEditor")}
              onClick={onClose}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
