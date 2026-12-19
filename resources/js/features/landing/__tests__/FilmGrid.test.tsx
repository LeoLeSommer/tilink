import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FilmGrid from "@/features/landing/components/FilmGrid";
import {
  FILM_WIDGET_IDS,
  placedWidgets,
  type FilmWidgetId,
} from "@/features/landing/helpers/film";
import I18nProvider from "@/shared/components/I18nProvider";

function renderGrid(placed?: readonly FilmWidgetId[]): string {
  return renderToStaticMarkup(
    <I18nProvider locale="en">
      <FilmGrid placed={placed} />
    </I18nProvider>,
  );
}

describe("FilmGrid", () => {
  it("shows all five widgets placed by default for SSR", () => {
    const markup = renderGrid();

    expect(markup).toContain('data-film-grid="true"');
    expect(markup).toContain('class="landing-card landing-card-profile');
    expect(markup.match(/data-placed="true"/g) ?? []).toHaveLength(5);
    expect(markup).not.toContain('data-placed="false"');
    expect(markup).not.toContain("<iframe");
  });

  it("keeps unplaced widgets in the grid with their class and index", () => {
    const markup = renderGrid(placedWidgets(0.45));

    expect(markup).toContain('data-film-widget="text" data-placed="true"');
    expect(markup).toContain('data-film-widget="links" data-placed="true"');
    expect(markup).toContain('data-film-widget="image" data-placed="true"');
    expect(markup).toContain('data-film-widget="gallery" data-placed="false"');
    expect(markup).toContain('data-film-widget="spotify" data-placed="false"');
    expect(markup).toMatch(/--i:\s*0/);
    expect(markup).toMatch(/--i:\s*4/);
  });

  it("exposes the fill order as the widget order", () => {
    expect(FILM_WIDGET_IDS).toEqual([
      "text",
      "links",
      "image",
      "gallery",
      "spotify",
    ]);
  });
});
