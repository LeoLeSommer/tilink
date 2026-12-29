import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: () => null,
  useForm: (data: Record<string, unknown>) => ({
    data,
    setData: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: {},
  }),
  usePage: () => ({
    props: { auth: { user: null }, mediaBaseUrl: "", locale: "en" },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import ErrorPage from "@/pages/Error";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Show from "@/pages/Pages/Show";
import Premium from "@/pages/Premium";
import Slug from "@/pages/Slug";
import type { PageDocument } from "@/shared/page/types";
import { deriveHueTint } from "@/themes/themeTokens";

type PageThemeId = PageDocument["theme"]["themeId"];

const baseDocument: PageDocument = {
  profile: { name: "Taylor", description: "A few words" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

function documentWithTheme(
  themeId: PageThemeId,
  mode: "light" | "dark" = "light",
): PageDocument {
  return {
    ...baseDocument,
    theme: { themeId, mode },
  };
}

function renderShow(content: PageDocument): string {
  return renderToStaticMarkup(
    <Show
      content={content}
      edited={false}
      locale="en"
      onboarding={false}
      ownerId={null}
      pageUrl="https://tilink.test/hello"
      branded={false}
      revision={1}
      slug="hello"
    />,
  );
}

describe("page theme boundaries", () => {
  it("does not mount the page theme on non-Show pages", () => {
    const pages: [string, string][] = [
      ["Login", renderToStaticMarkup(<Login locale="en" />)],
      ["Premium", renderToStaticMarkup(<Premium locale="en" />)],
      [
        "Slug",
        renderToStaticMarkup(
          <Slug baseUrl="https://tilink.test" locale="en" />,
        ),
      ],
      [
        "Error",
        renderToStaticMarkup(
          <ErrorPage error={{ status: 404, message: "Not found" }} />,
        ),
      ],
    ];

    for (const [name, markup] of pages) {
      expect(markup, name).not.toContain("page-theme");
      expect(markup, name).not.toContain("data-theme=");
      expect(markup, name).not.toContain("data-tint=");
      expect(markup, name).not.toContain("data-mode=");
    }
  });

  it("scopes the landing preview as the only page-theme wrapper during SSR", () => {
    const markup = renderToStaticMarkup(
      <Landing
        baseUrl="https://tilink.test"
        dashboardHref={null}
        hasPage={false}
        locale="en"
      />,
    );

    expect(markup.match(/page-theme/g) ?? []).toHaveLength(1);
    expect(markup.match(/data-theme=/g) ?? []).toHaveLength(1);
    expect(markup.match(/data-tint=/g) ?? []).toHaveLength(1);
    expect(markup.match(/data-mode=/g) ?? []).toHaveLength(1);
    expect(markup).toMatch(
      /class="page-theme landing-preview"[^>]*data-landing-preview="true"[^>]*data-mode="light"[^>]*data-theme="basic"[^>]*data-tint="sage"/,
    );

    const outsidePreview = markup.replace(
      /<div[^>]*data-landing-preview="true"[^>]*>/,
      "",
    );

    expect(outsidePreview).not.toContain("page-theme");
    expect(outsidePreview).not.toContain("data-theme=");
    expect(outsidePreview).not.toContain("data-tint=");
    expect(outsidePreview).not.toContain("data-mode=");
  });

  it("scopes the Show canvas with wrapper attributes during SSR", () => {
    const markup = renderShow(documentWithTheme("basic", "light"));

    expect(markup).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="basic"[^>]*data-tint="sage"/,
    );
    expect(markup).not.toContain('class="page-theme dark"');
    expect(markup).not.toContain('class="page-theme light"');
  });

  it("uses the resolved page mode and omits data-tint for fixed themes", () => {
    const popPunk = renderShow(documentWithTheme("pop-punk", "light"));

    expect(popPunk).toMatch(
      /class="page-theme"[^>]*data-mode="dark"[^>]*data-theme="pop-punk"/,
    );
    expect(popPunk).not.toContain("data-tint=");

    const hippie = renderShow(documentWithTheme("hippie", "dark"));

    expect(hippie).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="hippie"/,
    );
    expect(hippie).not.toContain("data-tint=");

    const cloud = renderShow(documentWithTheme("cloud", "dark"));

    expect(cloud).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="cloud"/,
    );
    expect(cloud).not.toContain("data-tint=");

    const sakura = renderShow(documentWithTheme("sakura", "dark"));

    expect(sakura).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="sakura"/,
    );
    expect(sakura).not.toContain("data-tint=");
  });

  it("passes the stored mode and drops data-tint for the fixed-palette pool theme", () => {
    const light = renderShow(documentWithTheme("pool", "light"));

    expect(light).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="pool"/,
    );

    const dark = renderShow(documentWithTheme("pool", "dark"));

    expect(dark).toMatch(
      /class="page-theme"[^>]*data-mode="dark"[^>]*data-theme="pool"/,
    );
    expect(light).not.toContain("data-tint=");
    expect(dark).not.toContain("data-tint=");
  });

  it("passes the stored mode and drops data-tint for the fixed-palette beach theme", () => {
    const light = renderShow(documentWithTheme("beach", "light"));

    expect(light).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="beach"/,
    );

    const dark = renderShow(documentWithTheme("beach", "dark"));

    expect(dark).toMatch(
      /class="page-theme"[^>]*data-mode="dark"[^>]*data-theme="beach"/,
    );
    expect(light).not.toContain("data-tint=");
    expect(dark).not.toContain("data-tint=");
  });

  it("passes the stored mode and drops data-tint for the dual-mode nocturne theme", () => {
    const light = renderShow(documentWithTheme("nocturne", "light"));

    expect(light).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="nocturne"/,
    );

    const dark = renderShow(documentWithTheme("nocturne", "dark"));

    expect(dark).toMatch(
      /class="page-theme"[^>]*data-mode="dark"[^>]*data-theme="nocturne"/,
    );
    expect(light).not.toContain("data-tint=");
    expect(dark).not.toContain("data-tint=");
  });

  it("passes the stored mode through for the tintable aquarelle theme", () => {
    const light = renderShow(documentWithTheme("aquarelle", "light"));

    expect(light).toMatch(
      /class="page-theme"[^>]*data-mode="light"[^>]*data-theme="aquarelle"[^>]*data-tint="plum"/,
    );

    const dark = renderShow(documentWithTheme("aquarelle", "dark"));

    expect(dark).toMatch(
      /class="page-theme"[^>]*data-mode="dark"[^>]*data-theme="aquarelle"[^>]*data-tint="plum"/,
    );
  });

  it("drops data-tint and derives the primary for a custom aquarelle hue", () => {
    const markup = renderShow({
      ...baseDocument,
      theme: { themeId: "aquarelle", mode: "light", tintHue: 210 },
    });

    expect(markup).toContain('data-theme="aquarelle"');
    expect(markup).not.toContain("data-tint=");
    expect(markup).toContain(`--primary:${deriveHueTint(210, "light")}`);
  });
});
