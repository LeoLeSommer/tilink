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

import ShopWidget from "@/features/home/widgets/shop/ShopWidget";
import type { ShopWidgetData } from "@/features/home/widgets/shop/types";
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

const products = [
  {
    title: "T-shirt",
    priceCents: 2_500,
    url: "https://shop.example/tee",
    image: "media:shop/tee.jpg",
    soldOut: false,
  },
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
