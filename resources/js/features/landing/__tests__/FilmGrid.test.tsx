import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FilmGrid from "@/features/landing/components/FilmGrid";
import {
  ARRANGE_FINAL_ORDER,
  arrangeState,
} from "@/features/landing/helpers/arrange";
import {
  FILM_WIDGET_IDS,
  placedWidgets,
  type FilmWidgetId,
} from "@/features/landing/helpers/film";
import I18nProvider from "@/shared/components/I18nProvider";

function renderGrid(
  placed?: readonly FilmWidgetId[],
  slots?: Record<FilmWidgetId, number>,
  lifted?: FilmWidgetId | null,
): string {
  return renderToStaticMarkup(
    <I18nProvider locale="en">
      <FilmGrid lifted={lifted} placed={placed} slots={slots} />
    </I18nProvider>,
  );
}

describe("FilmGrid", () => {
  it("shows all five widgets placed in the settled order for SSR", () => {
    const markup = renderGrid();

    expect(markup).toContain('data-film-grid="true"');
    expect(markup).toContain('class="landing-card landing-card-profile');
    expect(markup.match(/data-placed="true"/g) ?? []).toHaveLength(5);
    expect(markup).not.toContain('data-placed="false"');
    expect(markup).not.toContain("<iframe");

    const positions = ARRANGE_FINAL_ORDER.map((widget) =>
      markup.indexOf(`data-film-widget="${widget}"`),
    );

    expect(positions.every((position) => position > -1)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));

    ARRANGE_FINAL_ORDER.forEach((widget, slot) => {
      expect(markup).toMatch(
        new RegExp(`data-film-widget="${widget}" data-film-slot="${slot}"`),
      );
    });
  });

  it("keeps unplaced widgets in the grid with their class and fill index", () => {
    const markup = renderGrid(placedWidgets(0.45));

    expect(markup).toMatch(/data-film-widget="text"[^>]*data-placed="true"/);
    expect(markup).toMatch(/data-film-widget="links"[^>]*data-placed="true"/);
    expect(markup).toMatch(/data-film-widget="image"[^>]*data-placed="true"/);
    expect(markup).toMatch(
      /data-film-widget="gallery"[^>]*data-placed="false"/,
    );
    expect(markup).toMatch(
      /data-film-widget="spotify"[^>]*data-placed="false"/,
    );
    expect(markup).toMatch(/--i:\s*0/);
    expect(markup).toMatch(/--i:\s*4/);
  });

  it("applies the arrange slots and lifts the dragged widget", () => {
    const state = arrangeState(0.3);
    const markup = renderGrid(undefined, state.slots, state.dragged);

    expect(markup).toMatch(
      /data-film-widget="links" data-film-slot="0" data-film-lifted="true"/,
    );
    expect(markup).toMatch(
      /data-film-widget="text" data-film-slot="0" data-film-lifted="false"/,
    );
  });

  it("keeps the grid chapter fill order separate from the settled order", () => {
    expect(FILM_WIDGET_IDS).toEqual([
      "text",
      "links",
      "image",
      "gallery",
      "spotify",
    ]);
  });
});
