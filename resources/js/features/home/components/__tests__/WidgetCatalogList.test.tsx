import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pageState = vi.hoisted(() => ({ premium: false }));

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

import WidgetCatalogList, {
  WidgetCatalogButton,
} from "@/features/home/components/WidgetCatalogList";
import { WIDGET_CATALOG } from "@/features/home/widgets/definitions";
import Providers from "@/shared/components/Providers";

function render({
  disabled = false,
  initialGroupId,
  locale = "en",
  premium = false,
}: {
  disabled?: boolean;
  initialGroupId?: string;
  locale?: "en" | "fr";
  premium?: boolean;
} = {}): string {
  pageState.premium = premium;

  return renderToStaticMarkup(
    <Providers locale={locale}>
      <WidgetCatalogList
        disabled={disabled}
        initialGroupId={initialGroupId}
        onSelect={vi.fn()}
      />
    </Providers>,
  );
}

describe("WidgetCatalogList", () => {
  it("shows the essentials widgets and the category entries by default", () => {
    const markup = render();

    expect(markup).not.toContain("Essentials");
    expect(markup).toContain("Text");
    expect(markup).toContain("Link");
    expect(markup).not.toContain("Categories");
    expect(markup).toContain("Images");
    expect(markup).toContain("Video");
    expect(markup).toContain("Music");
    expect(markup).not.toContain('href="/premium"');
  });

  it("keeps widgets from collapsed categories out of the default view", () => {
    const markup = render();

    for (const label of [
      "Gallery",
      "YouTube",
      "Bandcamp",
      "Spotify",
      "Deezer",
      "Apple Music",
    ]) {
      expect(markup).not.toContain(label);
    }
  });

  it("disables every entry when disabled", () => {
    const markup = render({ disabled: true });

    expect(markup.match(/<button[^>]*\sdisabled(?:\s|=|>)/g)).toHaveLength(6);
  });

  it("renders the locked video entry as an in-place button, not a link to Premium", () => {
    const markup = render({ initialGroupId: "video" });

    expect(markup).toContain("Video");
    expect(markup).toContain("YouTube");
    expect(markup).not.toContain("<a ");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).toMatch(
      /<button[^>]*>(?:(?!<\/button>)[\s\S])*?lucide-lock/,
    );
    expect(markup).toContain("Premium");
    expect(markup).toContain('aria-pressed="false"');
    expect(markup).not.toContain("This widget is a Premium feature");
    expect(markup).not.toContain('role="status"');
  });

  it("keeps the locked video entry inert in a disabled catalog", () => {
    const markup = render({ disabled: true, initialGroupId: "video" });

    expect(markup.match(/<button[^>]*\sdisabled(?:\s|=|>)/g)).toHaveLength(2);
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("This widget is a Premium feature");
    expect(markup).not.toContain('role="status"');
    expect(markup).toMatch(
      /<button(?=[^>]*\sdisabled(?:\s|=|>))[^>]*>(?:(?!<\/button>)[\s\S])*?lucide-lock/,
    );
  });

  it("leaves the video entry unlocked for premium owners", () => {
    const markup = render({ initialGroupId: "video", premium: true });

    expect(markup).toContain("Video");
    expect(markup).toContain("YouTube");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
  });
});

describe("WidgetCatalogButton", () => {
  it("highlights a selected locked video row while its banner is visible", () => {
    const video = WIDGET_CATALOG.find((entry) => entry.type === "video")!;
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <WidgetCatalogButton
          definition={video}
          locked
          onLockedPress={vi.fn()}
          onSelect={vi.fn()}
          selected
        />
      </Providers>,
    );

    expect(markup).toMatch(/^<button[^>]*>/);
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('data-active="true"');
    expect(markup).toContain("relative z-10");
    expect(markup).toContain("ring-1 ring-primary/40");
    expect(markup).toContain("bg-accent");
    expect(markup).toContain("lucide-lock");
    expect(markup).not.toContain('href="/premium"');
  });
});
