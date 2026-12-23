import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  errors: {} as Record<string, string>,
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string } & {
    children?: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: state.errors,
  }),
}));

import SlugForm from "@/features/auth/components/SlugForm";
import I18nProvider from "@/shared/components/I18nProvider";

function render(locale: "en" | "fr" = "en"): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <SlugForm baseUrl="https://tilink.test" />
    </I18nProvider>,
  );
}

describe("SlugForm", () => {
  it("wires the slug error to the field with aria-describedby", () => {
    state.errors = { slug: "This address is already taken." };

    const markup = render();

    expect(markup).toContain('id="slug-error"');
    expect(markup).toContain("This address is already taken.");
    expect(markup).toMatch(
      /<input[^>]*id="slug"[^>]*aria-describedby="slug-error"[^>]*aria-invalid="true"/,
    );

    state.errors = {};
  });

  it("does not reference an error element without an error", () => {
    state.errors = {};

    const markup = render();

    expect(markup).not.toContain("aria-describedby");
    expect(markup).not.toContain('id="slug-error"');
  });

  it("localizes the error message", () => {
    state.errors = { slug: "This address is not available." };

    expect(render("fr")).toContain("Cette adresse n&#x27;est pas disponible.");

    state.errors = {};
  });
});
