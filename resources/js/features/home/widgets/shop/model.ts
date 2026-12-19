import type { WidgetModel } from "@/features/home/widgets/definition";
import {
  SHOP_MAX_PRICE_CENTS,
  SHOP_MAX_PRODUCTS,
  SHOP_MAX_TITLE,
} from "@/features/home/widgets/shop/price";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";

const SHOP_CARD_SIZES = ["2x2", "2x4", "4x2", "4x4"] as const;

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isShopProduct(value: unknown): value is ShopProduct {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const product = value as Record<string, unknown>;

  return (
    typeof product.title === "string" &&
    product.title.trim() !== "" &&
    product.title.trim().length <= SHOP_MAX_TITLE &&
    typeof product.priceCents === "number" &&
    Number.isInteger(product.priceCents) &&
    product.priceCents >= 0 &&
    product.priceCents <= SHOP_MAX_PRICE_CENTS &&
    typeof product.url === "string" &&
    isHttpUrl(product.url) &&
    (product.image === undefined ||
      (typeof product.image === "string" && product.image.trim() !== "")) &&
    typeof product.soldOut === "boolean"
  );
}

function isSameShopProduct(first: ShopProduct, second: ShopProduct): boolean {
  return (
    first.title === second.title &&
    first.priceCents === second.priceCents &&
    first.url === second.url &&
    first.image === second.image &&
    first.soldOut === second.soldOut
  );
}

function normalizeShopProduct(product: ShopProduct): ShopProduct {
  const title = product.title.trim();
  const url = product.url.trim();
  const trimmedImage = product.image?.trim();
  const image = trimmedImage === "" ? undefined : trimmedImage;

  return {
    title,
    priceCents: product.priceCents,
    url,
    soldOut: product.soldOut,
    ...(image === undefined ? {} : { image }),
  };
}

export const shopModel: WidgetModel<ShopWidgetData> = {
  type: "shop",
  sizes: SHOP_CARD_SIZES,
  defaultSize: "2x2",
  toolbarWidth: 252,
  add: {
    labelKey: "home.widgets.shop.addLabel",
    hintKey: "home.widgets.shop.addHint",
  },
  createData: () => ({ type: "shop", products: [] }),
  equals: (first, second) =>
    first.products.length === second.products.length &&
    first.products.every((product, index) => {
      const other = second.products[index];

      return other !== undefined && isSameShopProduct(product, other);
    }),
  normalize: (widget) => {
    const products = widget.products.map(normalizeShopProduct);
    const unchanged =
      products.length === widget.products.length &&
      products.every((product, index) => {
        const original = widget.products[index];

        return original !== undefined && isSameShopProduct(product, original);
      });

    return unchanged ? widget : { ...widget, products };
  },
  validate: (value): value is ShopWidgetData =>
    value.type === "shop" &&
    Array.isArray(value.products) &&
    value.products.length <= SHOP_MAX_PRODUCTS &&
    value.products.every(isShopProduct),
  isFullBleed: () => true,
};
