"use client";

import { Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  formatPriceCentsToEuros,
  parsePriceToCents,
  SHOP_MAX_TITLE,
} from "@/features/home/widgets/shop/price";
import type { ShopProduct } from "@/features/home/widgets/shop/types";
import { isHttpUrl } from "@/features/home/widgets/shop/validation";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

export type ShopProductTouched = {
  title: boolean;
  url: boolean;
};

function ShopProductPriceInput({
  id,
  onChange,
  product,
}: {
  id: string;
  onChange: (product: ShopProduct) => void;
  product: ShopProduct;
}) {
  const [priceText, setPriceText] = useState(() =>
    formatPriceCentsToEuros(product.priceCents),
  );

  return (
    <Input
      id={id}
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
      type="text"
      value={priceText}
    />
  );
}

export type ShopProductFieldsProps = {
  product: ShopProduct;
  touched: ShopProductTouched;
  onChange: (product: ShopProduct) => void;
  onTouch?: (field: keyof ShopProductTouched) => void;
  onRemove: () => void;
};

export function ShopProductFields({
  product,
  touched,
  onChange,
  onTouch,
  onRemove,
}: ShopProductFieldsProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const titleErrorId = useId();
  const priceId = useId();
  const urlId = useId();
  const urlErrorId = useId();
  const titleInvalid = touched.title && product.title.trim() === "";
  const urlInvalid = touched.url && !isHttpUrl(product.url);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={titleId}>{t("home.widgets.shop.productTitle")}</Label>
        <Input
          aria-describedby={titleInvalid ? titleErrorId : undefined}
          aria-invalid={titleInvalid ? true : undefined}
          id={titleId}
          maxLength={SHOP_MAX_TITLE}
          onChange={(event) => {
            onTouch?.("title");
            onChange({ ...product, title: event.target.value });
          }}
          value={product.title}
        />
        {titleInvalid ? (
          <p className="text-xs text-destructive" id={titleErrorId}>
            {t("home.widgets.shop.productTitleRequired")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={priceId}>{t("home.widgets.shop.productPrice")}</Label>
        <ShopProductPriceInput
          id={priceId}
          onChange={onChange}
          product={product}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={urlId}>{t("home.widgets.shop.productUrl")}</Label>
        <Input
          aria-describedby={urlInvalid ? urlErrorId : undefined}
          aria-invalid={urlInvalid ? true : undefined}
          autoCapitalize="off"
          autoCorrect="off"
          id={urlId}
          onChange={(event) => {
            onTouch?.("url");
            onChange({ ...product, url: event.target.value });
          }}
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          aria-pressed={product.soldOut}
          onClick={() => onChange({ ...product, soldOut: !product.soldOut })}
          type="button"
          variant={product.soldOut ? "destructive" : "outline"}
        >
          {t("home.widgets.shop.soldOut")}
        </Button>
        <Button onClick={onRemove} type="button" variant="destructive">
          <Trash2 />
          {t("home.widgets.shop.removeProduct")}
        </Button>
      </div>
    </div>
  );
}
