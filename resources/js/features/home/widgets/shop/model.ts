import type { WidgetModel } from "@/features/home/widgets/definition";
import { SHOP_MAX_PRODUCTS } from "@/features/home/widgets/shop/price";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";
import {
  isShopProduct,
  normalizeShopProduct,
} from "@/features/home/widgets/shop/validation";

const SHOP_CARD_SIZES = ["2x2", "2x4", "4x2", "4x4"] as const;

function isSameShopProduct(first: ShopProduct, second: ShopProduct): boolean {
  return (
    first.title === second.title &&
    first.priceCents === second.priceCents &&
    first.url === second.url &&
    first.image === second.image &&
    first.soldOut === second.soldOut
  );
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
