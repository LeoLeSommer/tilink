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
import { ShopProductFields } from "@/features/home/widgets/shop/ShopProductFields";
import ShopOverlay from "@/features/home/widgets/shop/ShopOverlay";
import { ShopProductTile } from "@/features/home/widgets/shop/ShopProductTile";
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

function buttons(markup: string): string[] {
  return Array.from(
    markup.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g),
    (match) => match[0],
  );
}

function buttonTags(markup: string, label: string): string[] {
  const attr = `aria-label="${label}"`;

  return buttons(markup).filter((tag) => tag.includes(attr));
}

function buttonTag(markup: string, label: string): string {
  const [tag] = buttonTags(markup, label);

  expect(tag).toBeDefined();

  return tag ?? "";
}

function buttonText(tag: string): string {
  return tag
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buttonWithText(markup: string, text: string): string {
  const tag = buttons(markup).find(
    (candidate) => buttonText(candidate) === text,
  );

  expect(tag).toBeDefined();

  return tag ?? "";
}

function inputWithValue(markup: string, value: string): string {
  const attr = `value="${value}"`;
  const index = markup.indexOf(attr);

  expect(index).toBeGreaterThan(-1);

  const open = markup.lastIndexOf("<input", index);

  return markup.slice(open, markup.indexOf(">", open) + 1);
}

function range(from: number, to: number): string[] {
  return Array.from(
    { length: to - from + 1 },
    (_, index) => `Product ${from + index}`,
  );
}

describe("ShopWidget", () => {
  it("renders linked poster tiles with the formatted price and empty alt images", () => {
    const markup = render({ type: "shop", products });
    const price = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "EUR",
    }).format(25);

    expect(markup).toContain("T-shirt");
    expect(markup).toContain(price);
    expect(markup).toContain('src="shop/tee.jpg"');
    expect(markup).toContain('alt=""');
    expect(markup).toContain('href="https://shop.example/tee"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain('draggable="false"');
    expect(markup).toContain("line-clamp-2 text-xs font-semibold");
    expect(markup).toContain("text-xs font-bold leading-tight");
    expect(markup).toContain("rounded-xl bg-muted");
  });

  it("renders sold-out products as unlinked greyed tiles with a top-left badge", () => {
    const markup = render({ type: "shop", products });

    expect(markup).toContain("Vinyle");
    expect(markup).toContain("Sold out");
    expect(markup).toContain("left-1.5 top-1.5");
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

  it("renders editing tiles as overlay-opening buttons without links or greying", () => {
    const markup = render({ type: "shop", products }, { editing: true });
    const editButtons = buttonTags(markup, "Edit shop");

    expect(markup).not.toContain("<a ");
    expect(markup).not.toContain('href="https://shop.example/tee"');
    expect(editButtons).toHaveLength(2);
    for (const tag of editButtons) {
      expect(tag).toContain("data-grid-drag");
      expect(tag).toContain("data-shop-tile");
      expect(tag).toContain('type="button"');
    }

    expect(markup).toContain("Sold out");
    expect(markup).not.toContain("grayscale");
  });

  it("renders distinct empty copy for visitors and for owners", () => {
    const visitor = render({ type: "shop", products: [] });

    expect(visitor).toContain("Shop");
    expect(visitor).toContain("No products yet");
    expect(visitor).not.toContain("Add your first product");
    expect(visitor).not.toContain("Show your products");
    expect(visitor).not.toContain("<button");
    expect(visitor).not.toContain("<a ");

    const owner = render({ type: "shop", products: [] }, { editing: true });

    expect(owner).toContain("Add your first product");
    expect(owner).toContain("Show your products and link out to their sale");
    expect(owner).not.toContain("No products yet");
    expect(buttonTag(owner, "Add product")).toContain("data-grid-drag");
  });

  it("paginates product tiles for each card size", () => {
    const widget = { type: "shop" as const, products: productList(17) };
    const expectations: Array<[CardSize, string[][]]> = [
      [
        "2x2",
        [range(1, 4), range(5, 8), range(9, 12), range(13, 16), range(17, 17)],
      ],
      ["2x4", [range(1, 8), range(9, 16), range(17, 17)]],
      ["4x2", [range(1, 8), range(9, 16), range(17, 17)]],
      ["4x4", [range(1, 16), range(17, 17)]],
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

    const five = render(
      { type: "shop", products: productList(5) },
      { size: "2x2" },
    );

    expect(pageSegments(five)).toHaveLength(2);
  });

  it("renders pagination dots only when there is more than one page", () => {
    const singlePage = render({
      type: "shop",
      products: productList(4),
    });

    expect(singlePage).not.toContain("Go to page");
    expect(singlePage).not.toContain("Previous page");
    expect(singlePage).not.toContain("Next page");

    const multiPage = render({ type: "shop", products: productList(9) });
    const dots = buttonTags(multiPage, "Go to page 1");

    expect(dots).toHaveLength(1);
    expect(buttonTags(multiPage, "Go to page 2")).toHaveLength(1);
    expect(buttonTags(multiPage, "Go to page 3")).toHaveLength(1);
    expect(buttonTags(multiPage, "Go to page 4")).toHaveLength(0);
    expect(dots[0]).toContain('aria-current="true"');
    expect(dots[0]).toContain("size-6");
    expect(buttonTag(multiPage, "Go to page 2")).not.toContain(
      'aria-current="true"',
    );
    expect(multiPage).toContain("bg-black/55");
    expect(multiPage).toContain("size-2");
  });

  it("renders edge arrows with localized labels and disabled bounds", () => {
    const markup = render({ type: "shop", products: productList(9) });
    const previous = buttonTag(markup, "Previous page");
    const next = buttonTag(markup, "Next page");

    expect(previous).toContain('disabled=""');
    expect(previous).toContain("bg-black/50");
    expect(previous).toContain("rounded-full");
    expect(next).not.toContain('disabled=""');
    expect(next).toContain("bg-black/50");

    const french = render(
      { type: "shop", products: productList(9) },
      { locale: "fr" },
    );

    expect(french).toContain('aria-label="Page précédente"');
    expect(french).toContain('aria-label="Page suivante"');
    expect(french).toContain('aria-label="Aller à la page 1"');
    expect(french).toContain('aria-label="Aller à la page 3"');
  });

  it("renders the monogram fallback for products without an image", () => {
    const markup = render({
      type: "shop",
      products: [
        {
          title: "Vinyle",
          priceCents: 1_550,
          url: "https://shop.example/vinyl",
          soldOut: false,
        },
      ],
    });

    expect(markup).toContain("from-muted to-secondary");
    expect(markup).toContain('text-muted-foreground/70">V</span>');
    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("lucide-shopping-bag");
  });
});

function renderOverlay(
  widget: ShopWidgetData,
  {
    locale = "en",
    initialSelection,
  }: { locale?: "en" | "fr"; initialSelection?: number } = {},
) {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <ShopOverlay
        initialSelection={initialSelection}
        onChange={vi.fn()}
        onClose={vi.fn()}
        widget={widget}
      />
    </Providers>,
  );
}

describe("ShopOverlay", () => {
  it("renders square product tiles with one reorder control row each", () => {
    const markup = renderOverlay({ type: "shop", products });

    expect(markup).toContain("aspect-square w-40");
    expect(markup).toContain("sm:w-44");
    expect(markup).toContain("T-shirt");
    expect(markup).toContain("Vinyle");
    expect(markup).toContain("Sold out");
    expect(markup).toContain("ring-primary");
    expect(markup).toContain("grayscale");
    expect(buttonTags(markup, "Drag to reorder")).toHaveLength(2);
    expect(buttonTags(markup, "Move product left")).toHaveLength(2);
    expect(buttonTags(markup, "Move product right")).toHaveLength(2);
    expect(buttonTags(markup, "Remove product")).toHaveLength(2);
    expect(buttonTags(markup, "Choose a product image")).toHaveLength(1);
    expect(buttonTags(markup, "Edit shop")).toHaveLength(1);

    const left = buttonTags(markup, "Move product left");
    const right = buttonTags(markup, "Move product right");

    expect(left[0]).toContain('disabled=""');
    expect(left[1]).not.toContain('disabled=""');
    expect(right[0]).not.toContain('disabled=""');
    expect(right[1]).toContain('disabled=""');
  });

  it("renders the add tile inside the scrollable strip with a visible label", () => {
    const markup = renderOverlay({
      type: "shop",
      products: productList(2),
    });
    const stripStart = markup.indexOf("data-shop-strip");
    const addIndex = markup.indexOf('aria-label="Add product"');
    const fadeIndex = markup.indexOf("inset-y-0 left-0");

    expect(stripStart).toBeGreaterThan(-1);
    expect(addIndex).toBeGreaterThan(stripStart);
    expect(addIndex).toBeLessThan(fadeIndex);
    expect(markup).toContain("flex w-max gap-3");
    expect(buttonTag(markup, "Add product")).not.toContain('disabled=""');
    expect(buttonText(buttonTag(markup, "Add product"))).toContain(
      "Add product",
    );
    expect(markup).toContain("2 / 24 products");
  });

  it("disables the add tile at the 24-product cap", () => {
    const full = renderOverlay({
      type: "shop",
      products: productList(24),
    });

    expect(buttonTag(full, "Add product")).toContain('disabled=""');
    expect(buttonTags(full, "Drag to reorder")).toHaveLength(24);
    expect(full).toContain("24 / 24 products");
  });

  it("shows the overlay empty copy and keeps the add tile available", () => {
    const markup = renderOverlay({ type: "shop", products: [] });

    expect(markup).toContain("No products yet. Add your first product.");
    expect(buttonTag(markup, "Add product")).not.toContain('disabled=""');
    expect(buttonTags(markup, "Drag to reorder")).toHaveLength(0);
    expect(markup).toContain("Done");
    expect(markup).not.toContain("Product title");
  });

  it("renders the inspector fields for the first product by default", () => {
    const markup = renderOverlay({ type: "shop", products });

    expect(markup).toContain(">Product title</label>");
    expect(markup).toContain(">Price in euros</label>");
    expect(markup).toContain(">Product link</label>");
    expect(inputWithValue(markup, "T-shirt")).toContain("id=");
    expect(inputWithValue(markup, "25")).toMatch(/inputmode="decimal"/i);
    expect(inputWithValue(markup, "https://shop.example/tee")).toContain(
      'type="url"',
    );
    expect(inputWithValue(markup, "T-shirt")).not.toContain(
      'aria-invalid="true"',
    );
    expect(markup).not.toContain("Title is required");
    expect(markup).not.toContain("Invalid URL");
    expect(buttonWithText(markup, "Sold out")).toContain(
      'aria-pressed="false"',
    );
    const remove = buttonWithText(markup, "Remove product");

    expect(remove).toContain("text-destructive");
    expect(markup).toContain("border-t border-border pt-4");
  });

  it("selects the requested initial product when the index is valid", () => {
    const second = renderOverlay(
      { type: "shop", products },
      { initialSelection: 1 },
    );

    expect(inputWithValue(second, "Vinyle")).toContain("id=");
    expect(inputWithValue(second, "15,50")).toContain("id=");
    expect(inputWithValue(second, "https://shop.example/vinyl")).toContain(
      "id=",
    );
    expect(buttonWithText(second, "Sold out")).toContain('aria-pressed="true"');

    const fallback = renderOverlay(
      { type: "shop", products },
      { initialSelection: 9 },
    );

    expect(inputWithValue(fallback, "T-shirt")).toContain("id=");
    expect(inputWithValue(fallback, "25")).toContain("id=");
  });

  it("translates the overlay labels and empty copy", () => {
    const markup = renderOverlay(
      { type: "shop", products: [] },
      { locale: "fr" },
    );

    expect(markup).toContain("Aucun produit pour l&#x27;instant.");
    expect(markup).toContain("Ajoutez votre premier produit.");
    expect(markup).toContain("Ajouter un produit");
    expect(markup).toContain("Terminé");

    const filled = renderOverlay(
      { type: "shop", products: [validProduct] },
      { locale: "fr" },
    );

    expect(filled).toContain("Titre du produit");
    expect(filled).toContain("Prix en euros");
    expect(filled).toContain("Lien du produit");
    expect(buttonWithText(filled, "Rupture")).toContain('aria-pressed="false"');
    expect(buttonWithText(filled, "Supprimer le produit")).toContain(
      "text-destructive",
    );
  });
});

function renderFields(
  product: ShopProduct,
  touched: { title: boolean; url: boolean },
  locale: "en" | "fr" = "en",
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <ShopProductFields
        onChange={vi.fn()}
        onRemove={vi.fn()}
        product={product}
        touched={touched}
      />
    </Providers>,
  );
}

describe("ShopProductFields", () => {
  const invalidDraft: ShopProduct = {
    title: "",
    priceCents: 0,
    url: "monshop.fr/tee",
    soldOut: false,
  };

  it("shows inline errors and aria-invalid for a touched invalid draft", () => {
    const markup = renderFields(invalidDraft, { title: true, url: true });
    const title = inputWithValue(markup, "");
    const url = inputWithValue(markup, "monshop.fr/tee");

    expect(markup).toContain("Title is required");
    expect(markup).toContain(
      "Invalid URL: it must start with http:// or https://",
    );
    expect(title).toContain('aria-invalid="true"');
    expect(title).toContain("aria-describedby=");
    expect(title).toMatch(/maxlength="120"/i);
    expect(url).toContain('aria-invalid="true"');
    expect(url).toContain("aria-describedby=");
    expect(inputWithValue(markup, "0")).toMatch(/inputmode="decimal"/i);
  });

  it("keeps a pristine draft free of errors", () => {
    const markup = renderFields(invalidDraft, { title: false, url: false });

    expect(markup).not.toContain("Title is required");
    expect(markup).not.toContain("Invalid URL");
    expect(inputWithValue(markup, "")).not.toContain('aria-invalid="true"');
    expect(inputWithValue(markup, "monshop.fr/tee")).not.toContain(
      'aria-invalid="true"',
    );
  });

  it("renders a valid product with its values and labels", () => {
    const markup = renderFields(validProduct, { title: false, url: false });

    expect(markup).toContain(">Product title</label>");
    expect(inputWithValue(markup, "T-shirt")).toContain("id=");
    expect(inputWithValue(markup, "25")).toContain("id=");
    expect(inputWithValue(markup, "https://shop.example/tee")).toContain(
      'type="url"',
    );
    expect(markup).not.toContain("Title is required");
    expect(markup).not.toContain("Invalid URL");
    expect(buttonWithText(markup, "Sold out")).toContain(
      'aria-pressed="false"',
    );
    expect(buttonWithText(markup, "Remove product")).toContain(
      "text-destructive",
    );
  });

  it("exposes the sold-out control as a visible pressed toggle", () => {
    const markup = renderFields(
      { ...validProduct, soldOut: true },
      { title: false, url: false },
    );
    const soldOut = buttonWithText(markup, "Sold out");

    expect(soldOut).toContain('aria-pressed="true"');
    expect(soldOut).toContain("text-destructive");
  });

  it("translates the field labels and errors", () => {
    const markup = renderFields(invalidDraft, { title: true, url: true }, "fr");

    expect(markup).toContain(">Titre du produit</label>");
    expect(markup).toContain(">Prix en euros</label>");
    expect(markup).toContain(">Lien du produit</label>");
    expect(markup).toContain("Le titre est obligatoire");
    expect(markup).toContain(
      "URL invalide : elle doit commencer par http:// ou https://",
    );
    expect(inputWithValue(markup, "")).toContain('aria-invalid="true"');
    expect(buttonWithText(markup, "Rupture")).toContain('aria-pressed="false"');
    expect(buttonWithText(markup, "Supprimer le produit")).toBeDefined();
  });
});

function renderTile(
  product: ShopProduct,
  {
    editing = false,
    locale = "en",
  }: { editing?: boolean; locale?: "en" | "fr" } = {},
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <div className="aspect-square w-40">
        <ShopProductTile editing={editing} product={product} />
      </div>
    </Providers>,
  );
}

describe("ShopProductTile", () => {
  it("renders the poster tile with a gradient caption and a bold price", () => {
    const markup = renderTile(validProduct);

    expect(markup).toContain('src="shop/tee.jpg"');
    expect(markup).toContain('alt=""');
    expect(markup).toContain("from-black/85 via-black/55 to-transparent");
    expect(markup).toContain("T-shirt");
    expect(markup).toContain("text-xs font-bold leading-tight");
    expect(markup).not.toContain("grayscale");
  });

  it("uses the monogram fallback instead of a placeholder icon grid", () => {
    const markup = renderTile({
      title: "T-shirt",
      priceCents: 2_500,
      url: "https://shop.example/tee",
      soldOut: false,
    });

    expect(markup).toContain("bg-gradient-to-br from-muted to-secondary");
    expect(markup).toContain('text-muted-foreground/70">T</span>');
    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("shopping-bag");
  });

  it("falls back to the neutral bag only when the title is empty", () => {
    const markup = renderTile({
      title: "  ",
      priceCents: 0,
      url: "",
      soldOut: false,
    });

    expect(markup).toContain("shopping-bag");
  });

  it("greys sold-out products outside edit mode and keeps the badge", () => {
    const soldOut = { ...validProduct, soldOut: true };
    const viewing = renderTile(soldOut);

    expect(viewing).toContain("Sold out");
    expect(viewing).toContain("left-1.5 top-1.5");
    expect(viewing).toContain("opacity-60 grayscale");

    const editing = renderTile(soldOut, { editing: true });

    expect(editing).toContain("Sold out");
    expect(editing).not.toContain("grayscale");
  });

  it("translates the sold-out badge", () => {
    const markup = renderTile(
      { ...validProduct, soldOut: true },
      { locale: "fr" },
    );

    expect(markup).toContain("Rupture");
  });
});
