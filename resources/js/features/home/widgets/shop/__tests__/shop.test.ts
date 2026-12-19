import { shopModel } from "@/features/home/widgets/shop/model";
import {
  formatPriceCents,
  formatPriceCentsToEuros,
  parsePriceToCents,
  SHOP_MAX_PRICE_CENTS,
  SHOP_MAX_PRODUCTS,
} from "@/features/home/widgets/shop/price";
import type { ShopProduct } from "@/features/home/widgets/shop/types";

function product(overrides: Partial<ShopProduct> = {}): ShopProduct {
  return {
    title: "T-shirt",
    priceCents: 2_500,
    url: "https://shop.example/tee",
    soldOut: false,
    ...overrides,
  };
}

describe("shopModel", () => {
  it("creates an empty shop", () => {
    expect(shopModel.createData()).toEqual({ type: "shop", products: [] });
  });

  it("only allows the supported sizes and defaults to 2x2", () => {
    expect(shopModel.sizes).toEqual(["2x2", "2x4", "4x2", "4x4"]);
    expect(shopModel.defaultSize).toBe("2x2");
    expect(shopModel.toolbarWidth).toBe(252);
  });

  it("is always full bleed", () => {
    expect(shopModel.isFullBleed({ type: "shop", products: [] }, "2x2")).toBe(
      true,
    );
    expect(
      shopModel.isFullBleed({ type: "shop", products: [product()] }, "4x4"),
    ).toBe(true);
  });

  it("validates the product list", () => {
    expect(shopModel.validate({ type: "shop", products: [product()] })).toBe(
      true,
    );
    expect(shopModel.validate({ type: "shop", products: [] })).toBe(true);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ image: "media:shop/tee.jpg" })],
      }),
    ).toBe(true);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ title: "a".repeat(120) })],
      }),
    ).toBe(true);

    expect(shopModel.validate({ type: "shop", products: "nope" })).toBe(false);
    expect(shopModel.validate({ type: "gallery", products: [] })).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ title: "  " })],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ title: "a".repeat(121) })],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ priceCents: -1 })],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ priceCents: 12.5 })],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ priceCents: SHOP_MAX_PRICE_CENTS + 1 })],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ url: "ftp://shop.example/tee" })],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({ type: "shop", products: [product({ url: "" })] }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [product({ image: "  " })],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: [{ ...product(), soldOut: "yes" }],
      }),
    ).toBe(false);
    expect(
      shopModel.validate({
        type: "shop",
        products: Array.from({ length: SHOP_MAX_PRODUCTS + 1 }, () =>
          product(),
        ),
      }),
    ).toBe(false);
  });

  it("compares product fields in order", () => {
    const first = { type: "shop" as const, products: [product()] };

    expect(
      shopModel.equals(first, {
        type: "shop",
        products: [{ ...product(), title: "T-shirt" }],
      }),
    ).toBe(true);
    expect(
      shopModel.equals(first, { type: "shop", products: [product()] }),
    ).toBe(true);
    expect(
      shopModel.equals(first, {
        type: "shop",
        products: [product({ soldOut: true })],
      }),
    ).toBe(false);
    expect(
      shopModel.equals(first, {
        type: "shop",
        products: [product({ image: "media:shop/tee.jpg" })],
      }),
    ).toBe(false);
    expect(
      shopModel.equals(first, {
        type: "shop",
        products: [product(), product()],
      }),
    ).toBe(false);
  });

  it("normalizes titles, urls and optional images", () => {
    const widget = {
      type: "shop" as const,
      products: [
        product({
          title: " T-shirt ",
          url: " https://shop.example/tee ",
          image: " media:shop/tee.jpg ",
        }),
      ],
    };

    expect(shopModel.normalize(widget)).toEqual({
      type: "shop",
      products: [
        {
          title: "T-shirt",
          priceCents: 2_500,
          url: "https://shop.example/tee",
          image: "media:shop/tee.jpg",
          soldOut: false,
        },
      ],
    });

    const withoutImage = shopModel.normalize({
      type: "shop",
      products: [product({ title: " Print ", image: "   " })],
    });

    expect(withoutImage.products[0]).toEqual({
      title: "Print",
      priceCents: 2_500,
      url: "https://shop.example/tee",
      soldOut: false,
    });
    expect("image" in (withoutImage.products[0] ?? {})).toBe(false);

    const clean = { type: "shop" as const, products: [product()] };

    expect(shopModel.normalize(clean)).toBe(clean);
  });
});

describe("shop price helpers", () => {
  it("parses euro inputs into cents", () => {
    expect(parsePriceToCents("25")).toBe(2_500);
    expect(parsePriceToCents("25,50")).toBe(2_550);
    expect(parsePriceToCents("25.50")).toBe(2_550);
    expect(parsePriceToCents("25,5")).toBe(2_550);
    expect(parsePriceToCents("0")).toBe(0);
    expect(parsePriceToCents(" 12 ")).toBe(1_200);
  });

  it("rejects invalid euro inputs", () => {
    for (const value of [
      "",
      "abc",
      "-5",
      "12.345",
      "25,",
      "1e3",
      "2500000",
      "1000000.01",
    ]) {
      expect(parsePriceToCents(value), value).toBeNull();
    }
  });

  it("formats cents back to the euro input", () => {
    expect(formatPriceCentsToEuros(2_500)).toBe("25");
    expect(formatPriceCentsToEuros(2_550)).toBe("25,50");
    expect(formatPriceCentsToEuros(5)).toBe("0,05");
  });

  it("formats prices with Intl.NumberFormat in the active locale", () => {
    expect(formatPriceCents(2_550, "en")).toBe(
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "EUR",
      }).format(25.5),
    );
    expect(formatPriceCents(2_550, "fr")).toBe(
      new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency: "EUR",
      }).format(25.5),
    );
  });
});
