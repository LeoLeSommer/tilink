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
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: {},
    reset: vi.fn(),
    clearErrors: vi.fn(),
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import HomeGrid from "@/features/home/components/HomeGrid";
import type { GridCard } from "@/features/home/helpers/gridLayout";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

const textCard: GridCard = { id: "card-1", size: "2x2", x: 0, y: 0 };
const linkCard: GridCard = { id: "card-2", size: "1x1", x: 2, y: 0 };
const imageCard: GridCard = { id: "card-3", size: "2x2", x: 0, y: 2 };

const pageDocument: PageDocument = {
  profile: {
    name: "Taylor",
    description: "Links and music",
    avatar: { uri: "/examples/avatar.png", scale: 1, offsetX: 0, offsetY: 0 },
  },
  theme: { themeId: "basic", mode: "light" },
  layouts: {
    mobile: [textCard, linkCard, imageCard],
    desktop: [textCard, linkCard, imageCard],
  },
  widgets: {
    "card-1": { type: "text", text: "Exprimez votre vibe !" },
    "card-2": { type: "link", url: "https://instagram.com/taylor", label: "" },
    "card-3": {
      type: "image",
      uri: "/examples/image.png",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      aspectRatio: 1,
      alt: "A sunset over the sea",
    },
  },
};

function renderVisitor(): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale="en">
        <ThemeProvider>
          <HomeGrid onboarding={false} ownerId={null} />
        </ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

describe("public page for visitors", () => {
  it("server-renders the text widget content outside the page payload", () => {
    const markup = renderVisitor();

    expect(markup).toMatch(
      /<p class="whitespace-pre-wrap break-words"[^>]*>Exprimez votre vibe !<\/p>/,
    );
  });

  it("has exactly one h1 containing the profile name", () => {
    const markup = renderVisitor();

    expect(markup.match(/<h1[^>]*>Taylor<\/h1>/g) ?? []).toHaveLength(1);
    expect(markup.match(/<h1/g) ?? []).toHaveLength(1);
  });

  it("exposes icon-only social links as text links and names the avatar", () => {
    const markup = renderVisitor();

    expect(markup).toContain(
      'aria-label="Open instagram.com (opens in a new tab)"',
    );
    expect(markup).toContain(
      '<span class="sr-only">Open instagram.com (opens in a new tab)</span>',
    );
    expect(markup).toContain('aria-label="Profile picture of Taylor"');
  });

  it("uses the image description as alt text and labels the open button", () => {
    const markup = renderVisitor();

    expect(markup).toContain('alt="A sunset over the sea"');
    expect(markup).toContain('<span class="sr-only">Open image</span>');
  });

  it("falls back to the generic avatar label and viewer label when empty", () => {
    const markup = renderToStaticMarkup(
      <PageDocumentProvider
        initialContent={{
          ...pageDocument,
          profile: { name: "", description: "" },
          widgets: {
            ...pageDocument.widgets,
            "card-3": {
              type: "image",
              uri: "/examples/image.png",
              scale: 1,
              offsetX: 0,
              offsetY: 0,
              aspectRatio: 1,
            },
          },
        }}
        initialRevision={1}
        slug="hello"
      >
        <Providers locale="en">
          <ThemeProvider>
            <HomeGrid onboarding={false} ownerId={null} />
          </ThemeProvider>
        </Providers>
      </PageDocumentProvider>,
    );

    expect(markup).toContain('aria-label="Profile picture"');
    expect(markup).toContain(
      '<h1 class="w-full truncate text-center text-xl font-bold text-muted-foreground">Your name</h1>',
    );
    expect(markup).toContain('alt=""');
  });
});
