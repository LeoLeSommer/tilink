import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { DropAnimation } from "@dnd-kit/core";

const pageState = vi.hoisted(() => ({
  user: { id: 1, email: "owner@example.com", name: "Owner" },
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
    errors: {},
    reset: vi.fn(),
    clearErrors: vi.fn(),
  }),
  usePage: () => ({
    props: {
      auth: { user: pageState.user },
      mediaBaseUrl: "",
      premium: false,
      pageUrl: "https://tilink.test/hello",
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import HomeCanvas from "@/features/home/components/HomeCanvas";
import HomeGrid from "@/features/home/components/HomeGrid";
import ProfileCard from "@/features/home/components/ProfileCard";
import {
  getGridMetrics,
  resolveLayout,
  type GridCard,
} from "@/features/home/helpers/gridLayout";
import useGridView from "@/features/home/hooks/useGridView";
import LinkWidget from "@/features/home/widgets/link/LinkWidget";
import TextWidget from "@/features/home/widgets/text/TextWidget";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

const textCard: GridCard = { id: "card-1", size: "2x2", x: 0, y: 0 };
const linkCard: GridCard = { id: "card-2", size: "1x1", x: 2, y: 0 };

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: {
    mobile: [textCard, linkCard],
    desktop: [textCard, linkCard],
  },
  widgets: {
    "card-1": { type: "text", text: "Hello world" },
    "card-2": { type: "link", url: "https://instagram.com/lea", label: "" },
  },
};

function wrap(node: ReactNode): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale="en">
        <ThemeProvider>{node}</ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

describe("editor widget cards", () => {
  it("names each card as a group without a button wrapper", () => {
    const markup = wrap(<HomeGrid onboarding={false} ownerId={1} />);

    expect(markup).toContain('aria-label="Text widget: Hello world"');
    expect(markup).toContain('aria-label="Link widget: instagram.com"');
    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-roledescription="movable widget"');
    expect(markup).not.toContain('role="button" tabindex="0"');
    expect(markup).not.toContain('aria-label="Text widget: Hello world"><div');
  });

  it("keeps a polite live region placeholder for announcements off the card", () => {
    const markup = wrap(<HomeGrid onboarding={false} ownerId={1} />);

    expect(markup).not.toContain("/out/hello/card-2");
  });
});

describe("onboarding inert canvas", () => {
  it("marks the page canvas inert and hidden while the tutorial runs", () => {
    const markup = wrap(<HomeGrid onboarding ownerId={1} />);

    expect(markup).toContain(
      'aria-hidden="true" class="relative pointer-events-none" inert=""',
    );
  });

  it("keeps the canvas interactive outside onboarding", () => {
    const markup = wrap(<HomeGrid onboarding={false} ownerId={1} />);

    expect(markup).not.toContain('class="relative pointer-events-none"');
  });
});

function ActiveCanvas(): ReactNode {
  const cards = [textCard, linkCard];
  const metrics = getGridMetrics(1024, 800);
  const layout = resolveLayout(cards, metrics.columns);
  const widgets = pageDocument.widgets;
  const view = useGridView({
    grid: { cards, layout, metrics },
    widgets: { widgets },
    drag: {
      previewLayout: null,
      previewRect: null,
      isDragging: false,
      isSettling: false,
    },
    activeCardId: "card-1",
    canEdit: true,
    showOnboarding: false,
    isEditing: true,
  });
  const noop = () => {};
  const drag = {
    previewRect: null,
    overlay: null,
    liftScale: 1,
    isDragging: false,
    isSettling: false,
    shouldIgnoreClick: () => false,
    sensors: [],
    accessibility: {
      announcements: {
        onDragStart: () => "",
        onDragOver: () => "",
        onDragEnd: () => "",
        onDragCancel: () => "",
      },
      screenReaderInstructions: { draggable: "move" },
    },
    dropAnimation: null as unknown as DropAnimation,
    onDragStart: noop,
    onDragMove: noop,
    onDragEnd: noop,
    onDragCancel: noop,
  };

  return (
    <HomeCanvas
      accents={2}
      drag={drag}
      editor={{
        activeCardId: "card-1",
        focusUrlRequest: null,
        handleOpenAddMenu: noop,
        handleSelectWidget: noop,
        handleActivateCard: noop,
        handleOpenOverlay: noop,
        handlePressLink: noop,
        handleRequestDelete: noop,
      }}
      fitted={{ fittedFontSizes: {}, handleWidgetFitted: noop }}
      grid={{ cards, metrics, setCardSize: noop }}
      isCompact={false}
      isEditing
      showOnboarding={false}
      view={view}
      widgets={{ widgets, updateWidget: noop }}
    />
  );
}

describe("widget toolbar order", () => {
  it("renders the active toolbar right after its card and before the next card", () => {
    const markup = wrap(<ActiveCanvas />);
    const activeCardIndex = markup.indexOf(
      'aria-label="Text widget: Hello world"',
    );
    const toolbarIndex = markup.indexOf('aria-label="Delete widget"');
    const nextCardIndex = markup.indexOf(
      'aria-label="Link widget: instagram.com"',
    );

    expect(activeCardIndex).toBeGreaterThan(-1);
    expect(toolbarIndex).toBeGreaterThan(activeCardIndex);
    expect(nextCardIndex).toBeGreaterThan(toolbarIndex);
    expect(markup).toContain('aria-label="Size 2 × 2"');
    expect(markup).toContain('aria-label="Size 4 × 4"');
  });
});

describe("inline edit field focus rings", () => {
  const ring = "focus-visible:ring-3 focus-visible:ring-ring/50";

  it("gives the profile name and description visible focus rings", () => {
    const markup = wrap(
      <ProfileCard
        editing
        onChange={vi.fn()}
        onPickAvatar={vi.fn()}
        profile={{ name: "Taylor", description: "Bio" }}
      />,
    );

    expect(markup).toContain(
      `aria-label="Profile name" class="w-full rounded-md bg-transparent p-0 text-center text-xl font-bold text-foreground placeholder:text-muted-foreground ${ring}`,
    );
    expect(markup).toContain(
      `aria-label="Profile description" class="w-full resize-none overflow-y-auto rounded-md`,
    );
    expect(markup).toContain(ring);
  });

  it("gives the text widget textarea a visible focus ring", () => {
    const markup = wrap(
      <TextWidget
        accessibilityLabel="Text of card 1"
        cardId="card-1"
        contentHeight={200}
        contentWidth={200}
        editing
        onChange={vi.fn()}
        placeholder="Write text"
        size="2x2"
        widget={{ type: "text", text: "Hello" }}
      />,
    );

    expect(markup).toContain(
      "h-full w-full resize-none overflow-hidden bg-transparent p-0 placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
    );
  });

  it("gives the link title and URL fields visible focus rings", () => {
    const markup = wrap(
      <LinkWidget
        accessibilityLabel="Link"
        cardId="card-2"
        contentHeight={200}
        contentWidth={200}
        editing
        onChange={vi.fn()}
        placeholder=""
        size="2x2"
        widget={{
          type: "link",
          url: "https://example.com/docs",
          label: "Docs",
        }}
      />,
    );

    expect(markup).toContain(
      `aria-label="Link title" class="w-full rounded-md`,
    );
    expect(markup).toContain(`aria-label="Link URL"`);
    expect(markup.match(new RegExp(ring, "g"))?.length).toBe(2);
  });
});
