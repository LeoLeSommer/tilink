import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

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

import ShopProductRow from "@/features/home/widgets/shop/ShopProductRow";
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
  }: { editing?: boolean; locale?: "en" | "fr" } = {},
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
        size="2x2"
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
  });

  it("renders the empty state when there are no products", () => {
    const markup = render({ type: "shop", products: [] });

    expect(markup).toContain("Add a shop");
    expect(markup).toContain(
      "Show your products and link to where they are sold",
    );
    expect(markup).not.toContain("<a ");
  });
});

function renderRow(product: ShopProduct, locale: "en" | "fr" = "en"): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <ul>
        <ShopProductRow
          onChange={vi.fn()}
          onRemove={vi.fn()}
          product={product}
        />
      </ul>
    </Providers>,
  );
}

function inputTag(markup: string, label: string): string {
  const attr = `aria-label="${label}"`;
  const index = markup.indexOf(attr);

  expect(index).toBeGreaterThan(-1);

  const open = markup.lastIndexOf("<input", index);

  return markup.slice(open, markup.indexOf(">", open) + 1);
}

describe("ShopProductRow", () => {
  it("shows inline errors and marks the offending inputs invalid", () => {
    const markup = renderRow({
      title: "",
      priceCents: 0,
      url: "monshop.fr/tee",
      soldOut: false,
    });

    expect(markup).toContain("Title is required");
    expect(markup).toContain(
      "Invalid URL: it must start with http:// or https://",
    );
    expect(inputTag(markup, "Product title")).toContain('aria-invalid="true"');
    expect(inputTag(markup, "Product link")).toContain('aria-invalid="true"');
  });

  it("only flags the field that is invalid", () => {
    const missingTitle = renderRow({
      ...validProduct,
      title: "   ",
    });

    expect(missingTitle).toContain("Title is required");
    expect(missingTitle).not.toContain("Invalid URL");
    expect(inputTag(missingTitle, "Product title")).toContain(
      'aria-invalid="true"',
    );
    expect(inputTag(missingTitle, "Product link")).not.toContain(
      'aria-invalid="true"',
    );

    const invalidUrl = renderRow({
      ...validProduct,
      url: "javascript:alert(1)",
    });

    expect(invalidUrl).not.toContain("Title is required");
    expect(invalidUrl).toContain(
      "Invalid URL: it must start with http:// or https://",
    );
    expect(inputTag(invalidUrl, "Product title")).not.toContain(
      'aria-invalid="true"',
    );
    expect(inputTag(invalidUrl, "Product link")).toContain(
      'aria-invalid="true"',
    );
  });

  it("translates the inline errors", () => {
    const markup = renderRow(
      { title: "", priceCents: 0, url: "", soldOut: false },
      "fr",
    );

    expect(markup).toContain("Le titre est obligatoire");
    expect(markup).toContain(
      "URL invalide : elle doit commencer par http:// ou https://",
    );
  });

  it("renders a valid product without errors", () => {
    const markup = renderRow(validProduct);

    expect(markup).toContain('value="T-shirt"');
    expect(markup).toContain('value="25"');
    expect(markup).toContain('value="https://shop.example/tee"');
    expect(markup).not.toContain('aria-invalid="true"');
    expect(markup).not.toContain("Title is required");
    expect(markup).not.toContain("Invalid URL");
  });
});
