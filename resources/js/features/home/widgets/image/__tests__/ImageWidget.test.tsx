import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    children?: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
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

import ImageToolbarActions from "@/features/home/widgets/image/ImageToolbarActions";
import ImageWidget from "@/features/home/widgets/image/ImageWidget";
import type { ImageWidgetData } from "@/features/home/widgets/image/types";
import Providers from "@/shared/components/Providers";

const image: ImageWidgetData = {
  type: "image",
  uri: "/examples/image.png",
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  aspectRatio: 1,
};

function renderImage(
  widget: ImageWidgetData,
  editing = false,
  locale: "en" | "fr" = "en",
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <ImageWidget
        accessibilityLabel="Image"
        cardId="card-3"
        contentHeight={200}
        contentWidth={200}
        editing={editing}
        onChange={vi.fn()}
        placeholder=""
        size="2x2"
        widget={widget}
      />
    </Providers>,
  );
}

describe("ImageWidget accessible labels", () => {
  it("uses the description as the view-mode image alt text", () => {
    const markup = renderImage({ ...image, alt: "A sunset over the sea" });

    expect(markup).toContain('alt="A sunset over the sea"');
    expect(markup).toContain('aria-label="Open image"');
    expect(markup).toContain('<span class="sr-only">Open image</span>');
  });

  it("keeps an empty alt when no description is set", () => {
    const markup = renderImage(image);

    expect(markup).toContain('alt=""');
    expect(markup).not.toContain("A sunset over the sea");
  });

  it("keeps the editing overlay image decorative", () => {
    const markup = renderImage(
      { ...image, alt: "A sunset over the sea" },
      true,
    );

    expect(markup).toContain('aria-label="Replace image"');
    expect(markup).toContain('alt=""');
  });
});

describe("ImageToolbarActions", () => {
  it("renders the description action in the toolbar", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <ImageToolbarActions
          onChange={vi.fn()}
          onOpenOverlay={vi.fn()}
          onOpenUrlEditor={vi.fn()}
          onRequestFocusUrl={vi.fn()}
          size="2x2"
          widget={{ ...image, alt: "A sunset over the sea" }}
        />
      </Providers>,
    );

    expect(markup).toContain('aria-label="Edit image description"');
  });

  it("renders the French action label", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="fr">
        <ImageToolbarActions
          onChange={vi.fn()}
          onOpenOverlay={vi.fn()}
          onOpenUrlEditor={vi.fn()}
          onRequestFocusUrl={vi.fn()}
          size="2x2"
          widget={image}
        />
      </Providers>,
    );

    expect(markup).toContain(
      'aria-label="Modifier la description de l&#x27;image"',
    );
  });
});
