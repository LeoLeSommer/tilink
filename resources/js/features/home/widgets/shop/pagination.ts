import type { CardSize } from "@/features/home/helpers/gridLayout";

export type ShopPageLayout = {
  columns: number;
  rows: number;
  perPage: number;
};

const DEFAULT_SHOP_PAGE_LAYOUT: ShopPageLayout = {
  columns: 2,
  rows: 2,
  perPage: 4,
};

const SHOP_PAGE_LAYOUTS: Partial<Record<CardSize, ShopPageLayout>> = {
  "2x2": { columns: 2, rows: 2, perPage: 4 },
  "2x4": { columns: 2, rows: 4, perPage: 8 },
  "4x2": { columns: 4, rows: 2, perPage: 8 },
  "4x4": { columns: 4, rows: 4, perPage: 16 },
};

export function getShopPageLayout(size: CardSize): ShopPageLayout {
  return SHOP_PAGE_LAYOUTS[size] ?? DEFAULT_SHOP_PAGE_LAYOUT;
}

export function getShopPageCount(count: number, size: CardSize): number {
  if (count <= 0) {
    return 0;
  }

  return Math.ceil(count / getShopPageLayout(size).perPage);
}

export function paginateShopProducts<T>(
  products: readonly T[],
  size: CardSize,
): T[][] {
  const { perPage } = getShopPageLayout(size);
  const pages: T[][] = [];

  for (let start = 0; start < products.length; start += perPage) {
    pages.push(products.slice(start, start + perPage));
  }

  return pages;
}

export function clampShopPage(
  page: number,
  count: number,
  size: CardSize,
): number {
  const maxPage = Math.max(0, getShopPageCount(count, size) - 1);

  return Math.min(Math.max(page, 0), maxPage);
}

export function moveShopProduct<T>(
  products: T[],
  from: number,
  to: number,
): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= products.length ||
    to >= products.length
  ) {
    return products;
  }

  const next = [...products];
  const [moved] = next.splice(from, 1);

  if (moved === undefined) {
    return products;
  }

  next.splice(to, 0, moved);

  return next;
}
