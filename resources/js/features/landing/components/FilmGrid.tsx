"use client";

import type { CSSProperties } from "react";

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
};

export default function FilmGrid({ placed = FILM_WIDGET_IDS }: FilmGridProps) {
  const placedSet = new Set(placed);
  const widgetProps = (id: FilmWidgetId, index: number) => ({
    "data-film-widget": id,
    "data-placed": (placedSet.has(id) ? "true" : "false") as "true" | "false",
    style: { "--i": index } as CSSProperties,
  });

  return (
    <div
      aria-hidden="true"
      className="landing-preview-grid landing-film-grid"
      data-film-grid="true"
    >
      <ProfileCard />
      <TextCard {...widgetProps("text", 0)} />
      <LinksCard {...widgetProps("links", 1)} />
      <ImageCard {...widgetProps("image", 2)} />
      <GalleryCard {...widgetProps("gallery", 3)} />
      <MusicCard {...widgetProps("spotify", 4)} />
    </div>
  );
}
