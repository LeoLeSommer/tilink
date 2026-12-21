import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import PageBoard from "@/features/landing/components/PageBoard";
import { LandingPreviewProvider } from "@/features/landing/components/LandingPreviewContext";
import {
  ARRANGE_FINAL_ORDER,
  arrangeState,
} from "@/features/landing/helpers/arrange";
import {
  PAGE_WIDGET_IDS,
  placedWidgets,
  type PageWidgetId,
} from "@/features/landing/helpers/timeline";
import I18nProvider from "@/shared/components/I18nProvider";

function renderBoard({
  lifted,
  placed,
  showSlots = false,
  slots,
  tone,
}: {
  lifted?: PageWidgetId | null;
  placed?: readonly PageWidgetId[];
  showSlots?: boolean;
  slots?: Record<PageWidgetId, number>;
  tone?: "theme" | "wire";
} = {}): string {
  return renderToStaticMarkup(
    <I18nProvider locale="en">
      <LandingPreviewProvider baseUrl="https://tilink.app">
        <div className="landing-board-frame">
          <PageBoard
            lifted={lifted}
            placed={placed}
            showSlots={showSlots}
            slots={slots}
            tone={tone}
          />
        </div>
      </LandingPreviewProvider>
    </I18nProvider>,
  );
}

describe("PageBoard", () => {
  it("shows all nine widgets placed in the settled order for SSR", () => {
    const markup = renderBoard();

    expect(markup).toContain('data-page-board="true"');
    expect(markup).toContain("landing-board");
    expect(markup).toContain("landing-card landing-card-profile");
    expect(markup.match(/data-placed="true"/g) ?? []).toHaveLength(9);
    expect(markup).not.toContain('data-placed="false"');
    expect(markup).not.toContain("<iframe");

    const positions = ARRANGE_FINAL_ORDER.map((widget) =>
      markup.indexOf(`data-page-widget="${widget}"`),
    );

    expect(positions.every((position) => position > -1)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));

    ARRANGE_FINAL_ORDER.forEach((widget, slot) => {
      expect(markup).toMatch(
        new RegExp(`data-page-widget="${widget}" data-page-slot="${slot}"`),
      );
    });
  });

  it("marks unplaced widgets without removing them from the grid", () => {
    const markup = renderBoard({ placed: placedWidgets(0.4) });

    expect(markup).toMatch(/data-page-widget="text"[^>]*data-placed="true"/);
    expect(markup).toMatch(/data-page-widget="gallery"[^>]*data-placed="true"/);
    expect(markup).toMatch(/data-page-widget="links"[^>]*data-placed="true"/);
    expect(markup).toMatch(/data-page-widget="event"[^>]*data-placed="true"/);
    expect(markup).toMatch(/data-page-widget="spotify"[^>]*data-placed="true"/);
    expect(markup).toMatch(
      /data-page-widget="social-instagram"[^>]*data-placed="false"/,
    );
    expect(markup).toMatch(
      /data-page-widget="social-linkedin"[^>]*data-placed="false"/,
    );
  });

  it("renders empty slot markers only when asked", () => {
    expect(renderBoard()).not.toContain("landing-board-empty");
    expect(
      renderBoard({ showSlots: true }).match(/landing-board-empty/g) ?? [],
    ).toHaveLength(9);
  });

  it("applies arrange slots and lifts the dragged widget", () => {
    const state = arrangeState(0.3);
    const markup = renderBoard({ lifted: state.dragged, slots: state.slots });

    expect(markup).toMatch(
      /data-page-widget="links" data-page-slot="2" data-page-lifted="true"/,
    );
    expect(markup).toMatch(
      /data-page-widget="text" data-page-slot="1" data-page-lifted="false"/,
    );
  });

  it("supports the wireframe tone and keeps the widget order", () => {
    const markup = renderBoard({ tone: "wire" });

    expect(markup).toContain("landing-board-wire");
    expect(PAGE_WIDGET_IDS).toEqual([
      "text",
      "gallery",
      "links",
      "event",
      "spotify",
      "social-instagram",
      "social-tiktok",
      "social-facebook",
      "social-linkedin",
    ]);
  });

  it("uses Miku's avatar with text and social widgets and a gallery carousel", () => {
    const markup = renderBoard();

    expect(markup.match(/landing-profile-avatar-art/g) ?? []).toHaveLength(1);
    expect(markup).toContain("tilink.app/mon-lien");
    expect(markup).not.toContain("/examples/miku.webp");
    expect(markup).not.toContain("miku-guitar");
    expect(markup).not.toContain("landing-card-image");
    expect(markup).not.toContain("landing-image-fill");
    expect(markup).toContain("landing-card-text");
    expect(markup).toContain("landing-text-copy");
    expect(markup).toContain("landing-card-event");
    expect(markup.match(/landing-card-social/g) ?? []).toHaveLength(4);
    expect(markup.match(/landing-social-icon/g) ?? []).toHaveLength(4);
    expect(markup).toContain("landing-gallery-slide");
    expect(markup).toContain("landing-gallery-nav-prev");
    expect(markup).toContain("landing-gallery-nav-next");
    expect(markup).toContain("landing-gallery-dots");
  });
});
