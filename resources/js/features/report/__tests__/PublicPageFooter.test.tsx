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
  useForm: (data: Record<string, unknown>) => ({
    data,
    setData: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: {},
  }),
  usePage: () => ({
    props: {
      auth: { user: null },
      mediaBaseUrl: "",
      locale: "en",
      premium: false,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import PublicPageFooter from "@/features/report/components/PublicPageFooter";
import Show from "@/pages/Pages/Show";
import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";
import type { PageDocument } from "@/shared/page/types";

const document: PageDocument = {
  profile: { name: "Taylor", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

function renderFooter(
  locale: SupportedLanguage,
  branded: boolean,
  inert = false,
): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <PublicPageFooter branded={branded} inert={inert} slug="hello" />
    </I18nProvider>,
  );
}

function renderShow(branded: boolean): string {
  return renderToStaticMarkup(
    <Show
      branded={branded}
      content={document}
      edited={false}
      locale="en"
      onboarding={false}
      ownerId={null}
      pageUrl="https://tilink.test/hello"
      revision={1}
      slug="hello"
    />,
  );
}

describe("PublicPageFooter", () => {
  it("renders the badge pill and a separate report link side by side on branded pages", () => {
    const markup = renderFooter("en", true);
    const reportAnchor =
      markup.match(/<a[^>]*href="\/report\/hello"[^>]*>.*?<\/a>/s)?.[0] ?? "";

    expect(markup.match(/<footer\b/g) ?? []).toHaveLength(1);
    expect(markup).toContain("pointer-events-none fixed inset-x-0");
    expect(markup).toContain("gap-2");
    expect(markup).toContain("whitespace-nowrap");
    expect(markup).toContain("flex-nowrap");
    expect(markup).toContain("Made with Tilink");
    expect(markup).toContain("Create yours");
    expect(markup).toContain("Report this page");
    expect(reportAnchor).toContain("min-h-6");
    expect(reportAnchor).toContain("text-muted-foreground");
    expect(reportAnchor).toContain("rounded-full");
    expect(reportAnchor).not.toContain("Made with Tilink");
    expect(markup.indexOf('href="/report/hello"')).toBeGreaterThan(
      markup.indexOf("Create yours"),
    );
  });

  it("renders the report link alone when the page is not branded", () => {
    const markup = renderFooter("en", false);

    expect(markup).toContain('href="/report/hello"');
    expect(markup).toContain("Report this page");
    expect(markup).not.toContain("Made with Tilink");
    expect(markup).not.toContain("Create yours");
    expect(markup).not.toContain('href="/login"');
  });

  it("localizes the report link in French", () => {
    const markup = renderFooter("fr", true);

    expect(markup).toContain("Fait avec Tilink");
    expect(markup).toContain("Créer la mienne");
    expect(markup).toContain("Signaler cette page");
  });

  it("marks the whole cluster inert and hidden from assistive tech while editing", () => {
    const markup = renderFooter("en", true, true);

    expect(markup).toMatch(/<footer[^>]*aria-hidden="true"[^>]*>/);
    expect(markup).toMatch(/<footer[^>]*\binert\b[^>]*>/);
  });

  it("mounts the report link on public pages both branded and without the badge", () => {
    const branded = renderShow(true);
    const unbranded = renderShow(false);

    expect(branded).toContain("Made with Tilink");
    expect(branded).toContain('href="/report/hello"');
    expect(unbranded).not.toContain("Made with Tilink");
    expect(unbranded).not.toContain("Create yours");
    expect(unbranded).toContain('href="/report/hello"');
    expect(unbranded).toContain("Report this page");
  });
});
