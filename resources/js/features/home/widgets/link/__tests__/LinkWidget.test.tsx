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

import LinkWidget from "@/features/home/widgets/link/LinkWidget";
import Providers from "@/shared/components/Providers";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";
import type { LinkWidgetData } from "@/features/home/widgets/link/types";
import type { CardSize } from "@/features/home/helpers/gridLayout";

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

function render(
  editing = false,
  widget: LinkWidgetData = {
    type: "link",
    url: "https://example.com/docs",
    label: "Docs",
  },
  size: CardSize = "2x2",
): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale="en">
        <LinkWidget
          accessibilityLabel="Link"
          cardId="card-1"
          contentHeight={200}
          contentWidth={200}
          editing={editing}
          onChange={vi.fn()}
          placeholder=""
          size={size}
          widget={widget}
        />
      </Providers>
    </PageDocumentProvider>,
  );
}

describe("LinkWidget", () => {
  it("renders the outbound tracking anchor instead of the raw external URL", () => {
    const markup = render();

    expect(markup).toContain('href="/out/hello/card-1"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).not.toContain('href="https://example.com/docs"');
  });

  it("renders no outbound anchor while editing", () => {
    const markup = render(true);

    expect(markup).not.toContain("/out/hello/card-1");
  });

  it("keeps the aria-label and adds real text for icon-only links", () => {
    const markup = render(
      false,
      {
        type: "link",
        url: "https://instagram.com/lea",
        label: "",
      },
      "1x1",
    );

    expect(markup).toContain(
      'aria-label="Open instagram.com (opens in a new tab)"',
    );
    expect(markup).toContain(
      '<span class="sr-only">Open instagram.com (opens in a new tab)</span>',
    );
  });

  it("exposes the link title as text for text browsers", () => {
    const markup = render();

    expect(markup).toContain('aria-label="Open Docs (opens in a new tab)"');
    expect(markup).toContain(
      '<span class="sr-only">Open Docs (opens in a new tab)</span>',
    );
  });
});
