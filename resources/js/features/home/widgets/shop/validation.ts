import {
  SHOP_MAX_PRICE_CENTS,
  SHOP_MAX_TITLE,
} from "@/features/home/widgets/shop/price";
import type { ShopProduct } from "@/features/home/widgets/shop/types";

const SHOP_MAX_URL = 2_048;

export type ShopProductDraftErrors = {
  title: "required" | "tooLong" | null;
  url: "invalid" | null;
};

export function isHttpUrl(value: string): boolean {
  const trimmed = value.trim();

  if (trimmed === "" || trimmed.length > SHOP_MAX_URL) {
    return false;
  }

  try {
    const url = new URL(trimmed);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isMediaUri(value: string): boolean {
  if (!value.startsWith("media:")) {
    return false;
  }

  const key = value.slice("media:".length);

  return (
    key !== "" &&
    !key.startsWith("/") &&
    !key.includes("..") &&
    /^[A-Za-z0-9/_.-]+$/.test(key)
  );
}

function isPublicPath(value: string): boolean {
  return (
    value.startsWith("/") &&
    value.length > 1 &&
    !value.includes("..") &&
    !value.includes("//")
  );
}

function isValidImageUri(value: string): boolean {
  const trimmed = value.trim();

  return (
    trimmed !== "" &&
    trimmed.length <= SHOP_MAX_URL &&
    (isMediaUri(trimmed) || isHttpUrl(trimmed) || isPublicPath(trimmed))
  );
}

export function getShopProductDraftErrors(
  product: ShopProduct,
): ShopProductDraftErrors {
  const title = product.title.trim();
  let titleError: ShopProductDraftErrors["title"] = null;

  if (title === "") {
    titleError = "required";
  } else if (title.length > SHOP_MAX_TITLE) {
    titleError = "tooLong";
  }

  return {
    title: titleError,
    url: isHttpUrl(product.url) ? null : "invalid",
  };
}

export function isSameShopProduct(
  first: ShopProduct,
  second: ShopProduct,
): boolean {
  return (
    first.title === second.title &&
    first.priceCents === second.priceCents &&
    first.url === second.url &&
    first.image === second.image &&
    first.soldOut === second.soldOut
  );
}

export function isValidShopProduct(product: ShopProduct): boolean {
  const errors = getShopProductDraftErrors(product);

  if (errors.title !== null || errors.url !== null) {
    return false;
  }

  if (
    !Number.isInteger(product.priceCents) ||
    product.priceCents < 0 ||
    product.priceCents > SHOP_MAX_PRICE_CENTS
  ) {
    return false;
  }

  if (typeof product.soldOut !== "boolean") {
    return false;
  }

  return product.image === undefined || isValidImageUri(product.image);
}

export function isShopProduct(value: unknown): value is ShopProduct {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const product = value as Record<string, unknown>;

  if (
    typeof product.title !== "string" ||
    typeof product.priceCents !== "number" ||
    typeof product.url !== "string" ||
    (product.image !== undefined && typeof product.image !== "string") ||
    typeof product.soldOut !== "boolean"
  ) {
    return false;
  }

  return isValidShopProduct({
    title: product.title,
    priceCents: product.priceCents,
    url: product.url,
    soldOut: product.soldOut,
    ...(product.image === undefined ? {} : { image: product.image }),
  });
}

export function normalizeShopProduct(product: ShopProduct): ShopProduct {
  const title = product.title.trim();
  const url = product.url.trim();
  const trimmedImage = product.image?.trim();
  const image =
    trimmedImage === undefined || trimmedImage === ""
      ? undefined
      : trimmedImage;

  return {
    title,
    priceCents: product.priceCents,
    url,
    soldOut: product.soldOut,
    ...(image === undefined ? {} : { image }),
  };
}
