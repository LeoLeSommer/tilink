import { shopModel } from "@/features/home/widgets/shop/model";
import {
  formatPriceCents,
  formatPriceCentsToEuros,
  parsePriceToCents,
  SHOP_MAX_PRICE_CENTS,
  SHOP_MAX_PRODUCTS,
  SHOP_MAX_TITLE,
} from "@/features/home/widgets/shop/price";
import type { ShopProduct } from "@/features/home/widgets/shop/types";
import {
  getShopProductDraftErrors,
  isHttpUrl,
  isValidShopProduct,
} from "@/features/home/widgets/shop/validation";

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

describe("shop product validation", () => {
  it("accepts a complete product with optional image omitted", () => {
    expect(isValidShopProduct(product())).toBe(true);
    expect(isValidShopProduct(product({ image: "media:shop/tee.jpg" }))).toBe(
      true,
    );
    expect(
      isValidShopProduct(product({ url: "http://shop.example/tee" })),
    ).toBe(true);
    expect(isValidShopProduct(product({ title: " T-shirt " }))).toBe(true);
    expect(isValidShopProduct(product({ priceCents: 0 }))).toBe(true);
    expect(
      isValidShopProduct(product({ priceCents: SHOP_MAX_PRICE_CENTS })),
    ).toBe(true);
    expect(getShopProductDraftErrors(product())).toEqual({
      title: null,
      url: null,
    });
  });

  it("requires a non-empty title of at most 120 characters", () => {
    for (const title of ["", "   "]) {
      expect(isValidShopProduct(product({ title })), title).toBe(false);
      expect(getShopProductDraftErrors(product({ title })).title).toBe(
        "required",
      );
    }

    expect(
      isValidShopProduct(product({ title: "a".repeat(SHOP_MAX_TITLE) })),
    ).toBe(true);
    expect(
      isValidShopProduct(product({ title: "a".repeat(SHOP_MAX_TITLE + 1) })),
    ).toBe(false);
    expect(
      getShopProductDraftErrors(
        product({ title: "a".repeat(SHOP_MAX_TITLE + 1) }),
      ).title,
    ).toBe("tooLong");
  });

  it("only accepts http(s) URLs", () => {
    for (const url of [
      "",
      "monshop.fr/tee",
      "javascript:alert(1)",
      "ftp://shop.example/tee",
      "http://",
      "https://",
      `https://shop.example/${"a".repeat(2_030)}`,
    ]) {
      expect(isHttpUrl(url), url).toBe(false);
      expect(isValidShopProduct(product({ url })), url).toBe(false);
      expect(getShopProductDraftErrors(product({ url })).url).toBe("invalid");
    }

    expect(isHttpUrl("https://shop.example/tee")).toBe(true);
    expect(isHttpUrl(" http://shop.example/tee ")).toBe(true);
    expect(
      getShopProductDraftErrors(product({ url: "https://shop.example/tee" })),
    ).toEqual({ title: null, url: null });
  });

  it("keeps the price as an integer within bounds", () => {
    for (const priceCents of [-1, 12.5, SHOP_MAX_PRICE_CENTS + 1, Number.NaN]) {
      expect(
        isValidShopProduct(product({ priceCents })),
        String(priceCents),
      ).toBe(false);
    }
  });

  it("validates the optional image URI", () => {
    for (const image of ["", "  ", "javascript:alert(1)", "media:../tee.jpg"]) {
      expect(isValidShopProduct(product({ image })), image).toBe(false);
    }

    expect(isValidShopProduct(product({ image: "media:shop/tee.jpg" }))).toBe(
      true,
    );
    expect(isValidShopProduct(product({ image: "/products/tee.jpg" }))).toBe(
      true,
    );
    expect(
      isValidShopProduct(product({ image: "https://cdn.example/tee.jpg" })),
    ).toBe(true);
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
