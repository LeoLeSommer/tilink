import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pageState: {
  user: { id: number; email: string; name: string } | null;
} = { user: null };
const viewportState = vi.hoisted(() => ({ width: 1024 }));

vi.mock("@/shared/hooks/useViewportWidth", () => ({
  default: () => viewportState.width,
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: {},
    reset: vi.fn(),
    clearErrors: vi.fn(),
  }),
  usePage: () => ({ props: { auth: { user: pageState.user } } }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import HomeGrid from "@/features/home/components/HomeGrid";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

const owner = { id: 1, email: "owner@example.com", name: "Owner" };
const visitor = { id: 2, email: "visitor@example.com", name: "Visitor" };

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "A few words" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

function renderPage(ownerId: number | null, onboarding = false): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale="en">
        <ThemeProvider>
          <HomeGrid onboarding={onboarding} ownerId={ownerId} />
        </ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

function expectReadOnly(markup: string) {
  expect(markup).toContain("Taylor");
  expect(markup).not.toContain(">Edit<");
  expect(markup).not.toContain("Add a widget");
  expect(markup).not.toContain("settings-panel");
}

describe("HomeGrid page ownership", () => {
  beforeEach(() => {
    pageState.user = null;
  });

  it("renders no edit affordances for a guest", () => {
    expectReadOnly(renderPage(owner.id));
  });

  it("renders no edit affordances for a signed-in non-owner", () => {
    pageState.user = visitor;

    expectReadOnly(renderPage(owner.id));
  });

  it("renders no edit affordances for everyone on an orphan page", () => {
    pageState.user = owner;

    expectReadOnly(renderPage(null));
  });

  it("opens edit mode by default for the owner", () => {
    pageState.user = owner;
    const markup = renderPage(owner.id);

    expect(markup).toContain("Taylor");
    expect(markup).toContain(">Done<");
    expect(markup).not.toContain(">Edit<");
    expect(markup).toContain("Add a widget");
    expect(markup).toContain("settings-panel");
  });
});

describe("HomeGrid onboarding", () => {
  beforeEach(() => {
    pageState.user = null;
  });

  it("shows the tutorial in place of the ProfileCard for the owner", () => {
    pageState.user = owner;
    const markup = renderPage(owner.id, true);

    expect(markup).toContain('data-onboarding="add-widget"');
    expect(markup).not.toContain("Taylor");
    expect(markup).not.toContain(">Edit<");
    expect(markup).not.toContain("settings-panel");
  });

  it("does not show the tutorial to guests or non-owners", () => {
    const guestMarkup = renderPage(owner.id, true);
    pageState.user = visitor;
    const visitorMarkup = renderPage(owner.id, true);

    for (const markup of [guestMarkup, visitorMarkup]) {
      expect(markup).not.toContain('data-onboarding="add-widget"');
      expect(markup).toContain("Taylor");
    }
  });

  it("shows the real ProfileCard once onboarding is complete", () => {
    pageState.user = owner;
    const markup = renderPage(owner.id, false);

    expect(markup).not.toContain('data-onboarding="add-widget"');
    expect(markup).toContain("Taylor");
    expect(markup).toContain(">Done<");
  });
});

describe("HomeGrid compact editor mode", () => {
  beforeEach(() => {
    pageState.user = owner;
    viewportState.width = 390;
  });

  afterEach(() => {
    viewportState.width = 1024;
  });

  it("starts the compact owner in view mode with the settings panel closed", () => {
    const markup = renderPage(owner.id);

    expect(markup).toContain("Taylor");
    expect(markup).toContain(">Edit<");
    expect(markup).not.toContain(">Done<");
    expect(markup).not.toContain('id="settings-panel"');
    expect(markup).not.toContain("settings-panel-aside");
    expect(markup).not.toContain(">Settings<");
    expect(markup).toContain("pb-[calc(env(safe-area-inset-bottom)+8.5rem)]");
    expect(markup).not.toContain(
      "pb-[calc(env(safe-area-inset-bottom)+7.5rem)]",
    );
  });

  it("keeps compact onboarding and visitors free of edit affordances", () => {
    const onboardingMarkup = renderPage(owner.id, true);
    expect(onboardingMarkup).toContain('data-onboarding="add-widget"');
    expect(onboardingMarkup).not.toContain(">Edit<");
    expect(onboardingMarkup).not.toContain('id="settings-panel"');

    pageState.user = visitor;
    const visitorMarkup = renderPage(owner.id);
    expect(visitorMarkup).toContain("Taylor");
    expect(visitorMarkup).not.toContain(">Edit<");
    expect(visitorMarkup).not.toContain('id="settings-panel"');
  });
});
