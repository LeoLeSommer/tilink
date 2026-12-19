"use client";

import type { CSSProperties } from "react";

import { ARRANGE_FINAL_ORDER, slotsForOrder } from "../helpers/arrange";
import { FILM_WIDGET_IDS, type FilmWidgetId } from "../helpers/film";
import {
  GalleryCard,
  ImageCard,
  LinksCard,
  MusicCard,
  ProfileCard,
  TextCard,
} from "./PreviewMockWidgets";

export type FilmGridProps = {
  placed?: readonly FilmWidgetId[];
  slots?: Record<FilmWidgetId, number>;
  lifted?: FilmWidgetId | null;
};

const DEFAULT_SLOTS = slotsForOrder(ARRANGE_FINAL_ORDER);

export default function FilmGrid({
  placed = FILM_WIDGET_IDS,
  slots = DEFAULT_SLOTS,
  lifted = null,
}: FilmGridProps) {
  const placedSet = new Set(placed);
  const widgetProps = (id: FilmWidgetId) => ({
    "data-film-widget": id,
    "data-film-slot": slots[id],
    "data-film-lifted": (lifted === id ? "true" : "false") as "true" | "false",
    "data-placed": (placedSet.has(id) ? "true" : "false") as "true" | "false",
    style: { "--i": FILM_WIDGET_IDS.indexOf(id) } as CSSProperties,
  });

  return (
    <div
      aria-hidden="true"
      className="landing-preview-grid landing-film-grid"
      data-film-grid="true"
    >
      <ProfileCard />
      <LinksCard {...widgetProps("links")} />
      <TextCard {...widgetProps("text")} />
      <MusicCard {...widgetProps("spotify")} />
      <ImageCard {...widgetProps("image")} />
      <GalleryCard {...widgetProps("gallery")} />
    </div>
  );
}
