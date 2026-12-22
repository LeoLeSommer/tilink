import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pageState = vi.hoisted(() => ({ premium: false }));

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
      premium: pageState.premium,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import GalleryOverlay from "@/features/home/widgets/gallery/GalleryOverlay";
import GalleryToolbarActions from "@/features/home/widgets/gallery/GalleryToolbarActions";
import Providers from "@/shared/components/Providers";

function images(count: number): string[] {
  return Array.from(
    { length: count },
    (_, index) => `media:photos/${index}.jpg`,
  );
}

function renderOverlay(count: number, premium: boolean): string {
  pageState.premium = premium;

  return renderToStaticMarkup(
    <Providers locale="en">
      <GalleryOverlay
        onChange={vi.fn()}
        onClose={vi.fn()}
        widget={{ type: "gallery", images: images(count) }}
      />
    </Providers>,
  );
}

function renderToolbar(count: number, premium: boolean): string {
  pageState.premium = premium;

  return renderToStaticMarkup(
    <Providers locale="en">
      <GalleryToolbarActions
        onChange={vi.fn()}
        onOpenOverlay={vi.fn()}
        onOpenUrlEditor={vi.fn()}
        onRequestFocusUrl={vi.fn()}
        size="2x2"
        widget={{ type: "gallery", images: images(count) }}
      />
    </Providers>,
  );
}

function buttonTag(markup: string, label: string): string {
  const attr = `aria-label="${label}"`;
  const index = markup.indexOf(attr);

  expect(index).toBeGreaterThan(-1);

  const open = markup.lastIndexOf("<button", index);

  return markup.slice(open, markup.indexOf(">", open) + 1);
}

describe("GalleryOverlay", () => {
  it("shows the free cap note and disables adding at eight images for free owners", () => {
    const markup = renderOverlay(8, false);

    expect(markup).toContain("8 images");
    expect(markup).toContain('href="/premium"');
    expect(markup).toContain("lucide-lock");
    expect(buttonTag(markup, "Add images")).toContain('disabled=""');
  });

  it("keeps small free galleries editable without a cap note", () => {
    const markup = renderOverlay(7, false);

    expect(markup).not.toContain("8 images");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(buttonTag(markup, "Add images")).not.toContain('disabled=""');
  });

  it("has no locks or cap note for premium owners", () => {
    const markup = renderOverlay(8, true);

    expect(markup).not.toContain("8 images");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(buttonTag(markup, "Add images")).not.toContain('disabled=""');
  });

  it("caps the per-image description inputs at the server alt limit", () => {
    const markup = renderOverlay(2, false);
    const inputs = markup.match(/<input[^>]*maxlength="300"[^>]*>/gi) ?? [];

    expect(inputs).toHaveLength(2);
  });
});

describe("GalleryToolbarActions", () => {
  it("locks galleries with more than eight images for free owners", () => {
    const markup = renderToolbar(9, false);

    expect(markup).toContain('href="/premium"');
    expect(markup).toContain("lucide-lock");
    expect(buttonTag(markup, "Edit gallery")).toContain('disabled=""');
  });

  it("keeps galleries up to eight images editable for free owners", () => {
    const markup = renderToolbar(8, false);

    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(buttonTag(markup, "Edit gallery")).not.toContain('disabled=""');
  });

  it("keeps large galleries editable for premium owners", () => {
    const markup = renderToolbar(12, true);

    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(buttonTag(markup, "Edit gallery")).not.toContain('disabled=""');
  });
});
