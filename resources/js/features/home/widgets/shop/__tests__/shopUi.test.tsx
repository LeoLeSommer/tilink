import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/components/ui/dialog", () => ({
  Dialog: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogContent: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogDescription: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogFooter: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogTitle: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
  usePage: () => ({
    props: {
      auth: { user: null },
      mediaBaseUrl: "",
      premium: false,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import type { CardSize } from "@/features/home/helpers/gridLayout";
import ShopOverlay from "@/features/home/widgets/shop/ShopOverlay";
import {
  ShopProductTile,
  ShopProductToolbar,
  ShopProductUrlEditor,
} from "@/features/home/widgets/shop/ShopProductEditor";
import ShopWidget from "@/features/home/widgets/shop/ShopWidget";
import type {
  ShopProduct,
  ShopWidgetData,
} from "@/features/home/widgets/shop/types";
import Providers from "@/shared/components/Providers";

function render(
  widget: ShopWidgetData,
  {
    editing = false,
    locale = "en",
    size = "2x2",
  }: { editing?: boolean; locale?: "en" | "fr"; size?: CardSize } = {},
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <ShopWidget
        accessibilityLabel="Shop"
        cardId="card-1"
        contentHeight={200}
        contentWidth={200}
        editing={editing}
        onChange={vi.fn()}
        onOpenOverlay={vi.fn()}
        placeholder=""
        size={size}
        widget={widget}
      />
    </Providers>,
  );
}

const validProduct: ShopProduct = {
  title: "T-shirt",
  priceCents: 2_500,
  url: "https://shop.example/tee",
  image: "media:shop/tee.jpg",
  soldOut: false,
};

const products: ShopProduct[] = [
  validProduct,
  {
    title: "Vinyle",
    priceCents: 1_550,
    url: "https://shop.example/vinyl",
    soldOut: true,
  },
];

function productList(count: number): ShopProduct[] {
  return Array.from({ length: count }, (_, index) => ({
    title: `Product ${index + 1}`,
    priceCents: 1_000 + index,
    url: `https://shop.example/${index + 1}`,
    soldOut: false,
  }));
}

function pageSegments(markup: string): string[] {
  return markup.split(/data-shop-page="\d+"/).slice(1);
}

function titlesIn(segment: string): string[] {
  return Array.from(new Set(segment.match(/Product \d+/g) ?? []));
}

function buttonTags(markup: string, label: string): string[] {
  const tags: string[] = [];
  const attr = `aria-label="${label}"`;
  let from = 0;

  for (;;) {
    const index = markup.indexOf(attr, from);

    if (index < 0) {
      break;
    }

    const open = markup.lastIndexOf("<button", index);

    tags.push(markup.slice(open, markup.indexOf(">", open) + 1));
    from = index + attr.length;
  }

  return tags;
}

function buttonTag(markup: string, label: string): string {
  const [tag] = buttonTags(markup, label);

  expect(tag).toBeDefined();

  return tag ?? "";
}

function inputTag(markup: string, label: string): string {
  const attr = `aria-label="${label}"`;
  const index = markup.indexOf(attr);

  expect(index).toBeGreaterThan(-1);

  const open = markup.lastIndexOf("<input", index);

  return markup.slice(open, markup.indexOf(">", open) + 1);
}

describe("ShopWidget", () => {
  it("renders linked tiles with the formatted price for available products", () => {
    const markup = render({ type: "shop", products });
    const price = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "EUR",
    }).format(25);

    expect(markup).toContain("T-shirt");
    expect(markup).toContain(price);
    expect(markup).toContain('src="shop/tee.jpg"');
    expect(markup).toContain('href="https://shop.example/tee"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain('draggable="false"');
  });

  it("renders sold-out products as unlinked greyed tiles with a sold-out badge", () => {
    const markup = render({ type: "shop", products });

    expect(markup).toContain("Vinyle");
    expect(markup).toContain("Sold out");
    expect(markup).not.toContain('href="https://shop.example/vinyl"');
    expect(markup.match(/<a\s/g) ?? []).toHaveLength(1);
    expect(markup).toContain("grayscale");
  });

  it("formats the price in the active locale", () => {
    const markup = render({ type: "shop", products }, { locale: "fr" });
    const price = new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
    }).format(25);

    expect(markup).toContain(price);
  });

  it("disables external links while editing", () => {
    const markup = render({ type: "shop", products }, { editing: true });

    expect(markup).not.toContain("<a ");
    expect(markup).not.toContain('href="https://shop.example/tee"');
    expect(markup).toContain("Edit shop");
    expect(markup).toContain("data-grid-drag");
  });

  it("renders the empty state when there are no products", () => {
    const markup = render({ type: "shop", products: [] });

    expect(markup).toContain("Add a shop");
    expect(markup).toContain(
      "Show your products and link to where they are sold",
    );
    expect(markup).not.toContain("<a ");
  });

  it("paginates product tiles for each card size", () => {
    const widget = { type: "shop" as const, products: productList(9) };
    const expectations: Array<[CardSize, string[][]]> = [
      [
        "2x2",
        [
          ["Product 1", "Product 2"],
          ["Product 3", "Product 4"],
          ["Product 5", "Product 6"],
          ["Product 7", "Product 8"],
          ["Product 9"],
        ],
      ],
      [
        "2x4",
        [
          ["Product 1", "Product 2", "Product 3", "Product 4"],
          ["Product 5", "Product 6", "Product 7", "Product 8"],
          ["Product 9"],
        ],
      ],
      [
        "4x2",
        [
          ["Product 1", "Product 2", "Product 3", "Product 4"],
          ["Product 5", "Product 6", "Product 7", "Product 8"],
          ["Product 9"],
        ],
      ],
      [
        "4x4",
        [
          [
            "Product 1",
            "Product 2",
            "Product 3",
            "Product 4",
            "Product 5",
            "Product 6",
            "Product 7",
            "Product 8",
          ],
          ["Product 9"],
        ],
      ],
    ];

    for (const [size, expectedPages] of expectations) {
      const markup = render(widget, { size });
      const segments = pageSegments(markup);

      expect(segments, size).toHaveLength(expectedPages.length);
      segments.forEach((segment, index) => {
        expect(titlesIn(segment), `${size} page ${index}`).toEqual(
          expectedPages[index],
        );
      });
    }
  });

  it("renders pagination dots only when there is more than one page", () => {
    const singlePage = render({
      type: "shop",
      products: productList(2),
    });

    expect(singlePage).not.toContain("Go to page");

    const multiPage = render({ type: "shop", products: productList(9) });
    const dots = buttonTags(multiPage, "Go to page 1");

    expect(dots).toHaveLength(1);
    expect(buttonTags(multiPage, "Go to page 5")).toHaveLength(1);
    expect(dots[0]).toContain('aria-current="true"');
    expect(buttonTag(multiPage, "Go to page 2")).not.toContain(
      'aria-current="true"',
    );
  });

  it("translates the pagination dot labels", () => {
    const markup = render(
      { type: "shop", products: productList(9) },
      { locale: "fr" },
    );

    expect(markup).toContain('aria-label="Aller à la page 1"');
    expect(markup).toContain('aria-label="Aller à la page 5"');
  });
});

function renderOverlay(widget: ShopWidgetData, locale: "en" | "fr" = "en") {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <ShopOverlay onChange={vi.fn()} onClose={vi.fn()} widget={widget} />
    </Providers>,
  );
}

describe("ShopOverlay", () => {
  it("renders square product tiles with reorder controls", () => {
    const markup = renderOverlay({ type: "shop", products });

    expect(markup).toContain("aspect-square w-40");
    expect(markup).toContain("sm:w-44");
    expect(markup).toContain("T-shirt");
    expect(markup).toContain("Vinyle");
    expect(markup).toContain("Sold out");
    expect(buttonTags(markup, "Drag to reorder")).toHaveLength(2);
    expect(buttonTags(markup, "Move product left")).toHaveLength(2);
    expect(buttonTags(markup, "Move product right")).toHaveLength(2);
    expect(buttonTags(markup, "Remove product")).toHaveLength(2);

    const left = buttonTags(markup, "Move product left");
    const right = buttonTags(markup, "Move product right");

    expect(left[0]).toContain('disabled=""');
    expect(left[1]).not.toContain('disabled=""');
    expect(right[0]).not.toContain('disabled=""');
    expect(right[1]).toContain('disabled=""');
  });

  it("keeps the add tile enabled below the product cap and disabled at 24", () => {
    const markup = renderOverlay({
      type: "shop",
      products: productList(2),
    });

    expect(buttonTag(markup, "Add product")).not.toContain('disabled=""');

    const full = renderOverlay({
      type: "shop",
      products: productList(24),
    });

    expect(buttonTag(full, "Add product")).toContain('disabled=""');
    expect(buttonTags(full, "Drag to reorder")).toHaveLength(24);
  });

  it("shows the empty hint and the add tile when there are no products", () => {
    const markup = renderOverlay({ type: "shop", products: [] });

    expect(markup).toContain(
      "Show your products and link to where they are sold",
    );
    expect(buttonTag(markup, "Add product")).not.toContain('disabled=""');
    expect(buttonTags(markup, "Drag to reorder")).toHaveLength(0);
    expect(markup).toContain("Done");
  });
});

function renderTile(
  product: ShopProduct,
  {
    editing = true,
    locale = "en",
  }: { editing?: boolean; locale?: "en" | "fr" } = {},
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <div className="aspect-square w-40">
        <ShopProductTile
          editing={editing}
          onChange={editing ? vi.fn() : undefined}
          product={product}
        />
      </div>
    </Providers>,
  );
}

describe("ShopProductTile editor", () => {
  it("shows inline title and price inputs with an inline error for an invalid draft", () => {
    const markup = renderTile({
      title: "",
      priceCents: 0,
      url: "monshop.fr/tee",
      soldOut: false,
    });

    expect(markup).toContain("Title is required");
    expect(inputTag(markup, "Product title")).toContain('aria-invalid="true"');
    expect(inputTag(markup, "Product title")).toContain("aria-describedby=");
    expect(inputTag(markup, "Product title")).toMatch(/maxlength="120"/i);
    expect(inputTag(markup, "Product title")).toContain('value=""');
    expect(inputTag(markup, "Price in euros")).toContain('value="0"');
  });

  it("translates the inline errors", () => {
    const markup = renderTile(
      { title: " ", priceCents: 0, url: "", soldOut: false },
      { locale: "fr" },
    );

    expect(markup).toContain("Le titre est obligatoire");
    expect(inputTag(markup, "Titre du produit")).toContain(
      'aria-invalid="true"',
    );
  });

  it("renders a valid draft without errors", () => {
    const markup = renderTile(validProduct);

    expect(inputTag(markup, "Product title")).toContain('value="T-shirt"');
    expect(inputTag(markup, "Product title")).not.toContain(
      'aria-invalid="true"',
    );
    expect(inputTag(markup, "Price in euros")).toContain('value="25"');
    expect(markup).not.toContain("Title is required");
  });

  it("keeps the preview rendering with formatted price and sold-out greying", () => {
    const markup = renderTile(
      { ...validProduct, soldOut: true },
      { editing: false },
    );

    expect(markup).toContain("T-shirt");
    expect(markup).toContain("Sold out");
    expect(markup).toContain("grayscale");
    expect(markup).not.toContain("<input");
  });
});

describe("ShopProductUrlEditor", () => {
  it("marks an invalid URL and shows the localized error", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <ShopProductUrlEditor
          onChange={vi.fn()}
          onClose={vi.fn()}
          product={{ ...validProduct, url: "monshop.fr/tee" }}
        />
      </Providers>,
    );

    expect(inputTag(markup, "Product link")).toContain('aria-invalid="true"');
    expect(inputTag(markup, "Product link")).toContain("aria-describedby=");
    expect(markup).toContain(
      "Invalid URL: it must start with http:// or https://",
    );
  });

  it("renders a valid URL without errors", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <ShopProductUrlEditor
          onChange={vi.fn()}
          onClose={vi.fn()}
          product={validProduct}
        />
      </Providers>,
    );

    expect(inputTag(markup, "Product link")).toContain(
      'value="https://shop.example/tee"',
    );
    expect(inputTag(markup, "Product link")).not.toContain(
      'aria-invalid="true"',
    );
    expect(markup).not.toContain("Invalid URL");
  });
});

describe("ShopProductToolbar", () => {
  it("renders the product actions and sold-out state", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <ShopProductToolbar
          onChange={vi.fn()}
          onClose={vi.fn()}
          onRemove={vi.fn()}
          product={{ ...validProduct, soldOut: true }}
        />
      </Providers>,
    );

    expect(markup).toContain("chrome-neutral");
    expect(buttonTag(markup, "Product link")).toBeDefined();
    expect(buttonTag(markup, "Sold out")).toContain('aria-pressed="true"');
    expect(buttonTag(markup, "Remove product")).toBeDefined();
    expect(buttonTag(markup, "Close product editor")).toBeDefined();
  });
});
