// @vitest-environment jsdom
import axe from "axe-core";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    children,
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    children?: ReactNode;
    href: string;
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
    flash: {},
  }),
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    transform: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: {},
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import LoginForm from "@/features/auth/components/LoginForm";
import HomeGrid from "@/features/home/components/HomeGrid";
import {
  applyAccessibilityPreferences,
  DEFAULT_A11Y_PREFERENCES,
  parseAccessibilityPreferences,
} from "@/shared/a11y/preferences";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "A few words" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

async function scan(markup: string): Promise<axe.AxeResults> {
  const container = document.createElement("div");

  container.innerHTML = markup;
  document.body.replaceChildren(container);

  return axe.run(container, {
    rules: {
      "color-contrast": { enabled: false },
    },
  });
}

function markupForHome(): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale="en">
        <ThemeProvider>
          <HomeGrid onboarding={false} ownerId={1} />
        </ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

describe("accessibility helpers", () => {
  it("parses stored preferences and falls back on invalid values", () => {
    expect(parseAccessibilityPreferences(null)).toEqual(
      DEFAULT_A11Y_PREFERENCES,
    );
    expect(parseAccessibilityPreferences("not json")).toEqual(
      DEFAULT_A11Y_PREFERENCES,
    );
    expect(
      parseAccessibilityPreferences(
        JSON.stringify({
          textScale: "xlarge",
          highContrast: true,
          motion: "reduce",
        }),
      ),
    ).toEqual({ textScale: "xlarge", highContrast: true, motion: "reduce" });
    expect(
      parseAccessibilityPreferences(
        JSON.stringify({
          textScale: "huge",
          highContrast: "yes",
          motion: "fast",
        }),
      ),
    ).toEqual(DEFAULT_A11Y_PREFERENCES);
  });

  it("applies preference attributes on the document root", () => {
    const root = document.createElement("html");

    applyAccessibilityPreferences(
      { textScale: "large", highContrast: true, motion: "reduce" },
      root,
    );

    expect(root.getAttribute("data-a11y-text")).toBe("large");
    expect(root.getAttribute("data-a11y-contrast")).toBe("high");
    expect(root.getAttribute("data-a11y-motion")).toBe("reduce");
  });

  it("exposes the skip link on auth screens", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <LoginForm />
      </Providers>,
    );

    expect(markup).toContain('href="#main-content"');
    expect(markup).toContain("Skip to content");
    expect(markup).toContain('id="main-content"');
  });
});

describe("automated accessibility checks", () => {
  it("finds no violation on the login form", async () => {
    const results = await scan(
      renderToStaticMarkup(
        <Providers locale="en">
          <LoginForm googleEnabled />
        </Providers>,
      ),
    );

    expect(results.violations).toEqual([]);
  });

  it("finds no violation on a public page", async () => {
    const results = await scan(markupForHome());

    expect(results.violations).toEqual([]);
  });
});
