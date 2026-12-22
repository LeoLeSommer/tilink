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

import ImageWidget from "@/features/home/widgets/image/ImageWidget";
import Providers from "@/shared/components/Providers";

describe("ImageWidget", () => {
  it("caps the alt text input at the server limit while editing", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <ImageWidget
          accessibilityLabel="Image"
          cardId="card-1"
          contentHeight={200}
          contentWidth={200}
          editing
          onChange={vi.fn()}
          placeholder=""
          size="2x2"
          widget={{
            type: "image",
            uri: "media:photos/cover.jpg",
            scale: 1,
            offsetX: 0,
            offsetY: 0,
            aspectRatio: 1,
          }}
        />
      </Providers>,
    );

    expect(markup).toMatch(/<input[^>]*aria-label="Image description"[^>]*>/);
    expect(markup).toMatch(/<input[^>]*maxlength="300"[^>]*>/i);
  });

  it("hides the alt text input for visitors", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <ImageWidget
          accessibilityLabel="Image"
          cardId="card-1"
          contentHeight={200}
          contentWidth={200}
          editing={false}
          onChange={vi.fn()}
          placeholder=""
          size="2x2"
          widget={{
            type: "image",
            uri: "media:photos/cover.jpg",
            scale: 1,
            offsetX: 0,
            offsetY: 0,
            aspectRatio: 1,
          }}
        />
      </Providers>,
    );

    expect(markup).not.toContain("maxlength");
  });
});
