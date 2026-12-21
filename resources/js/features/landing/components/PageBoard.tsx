"use client";

import type { CSSProperties } from "react";

import { ARRANGE_FINAL_ORDER, slotsForOrder } from "../helpers/arrange";
import { PAGE_WIDGET_IDS, type PageWidgetId } from "../helpers/timeline";
import {
  EventCard,
  GalleryCard,
  LinksCard,
  MusicCard,
  ProfileCard,
  SocialFacebookCard,
  SocialInstagramCard,
  SocialLinkedInCard,
  SocialTikTokCard,
  TextCard,
} from "./PreviewMockWidgets";

export type PageBoardProps = {
  placed?: readonly PageWidgetId[];
  slots?: Record<PageWidgetId, number>;
  lifted?: PageWidgetId | null;
  showSlots?: boolean;
  tone?: "theme" | "wire";
  className?: string;
};

const DEFAULT_SLOTS = slotsForOrder(ARRANGE_FINAL_ORDER);
const EMPTY_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export default function PageBoard({
  placed = PAGE_WIDGET_IDS,
  slots = DEFAULT_SLOTS,
  lifted = null,
  showSlots = false,
  tone = "theme",
  className,
}: PageBoardProps) {
  const placedSet = new Set(placed);
  const widgetProps = (id: PageWidgetId) => ({
    "data-page-widget": id,
    "data-page-slot": slots[id],
    "data-page-lifted": (lifted === id ? "true" : "false") as "true" | "false",
    "data-placed": (placedSet.has(id) ? "true" : "false") as "true" | "false",
    style: { "--i": PAGE_WIDGET_IDS.indexOf(id) } as CSSProperties,
  });
  const classes = [
    "landing-board",
    tone === "wire" ? "landing-board-wire" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div aria-hidden="true" className={classes} data-page-board="true">
      <ProfileCard />
      <LinksCard {...widgetProps("links")} />
      <TextCard {...widgetProps("text")} />
      <GalleryCard {...widgetProps("gallery")} />
      <MusicCard {...widgetProps("spotify")} />
      <EventCard {...widgetProps("event")} />
      <SocialInstagramCard {...widgetProps("social-instagram")} />
      <SocialTikTokCard {...widgetProps("social-tiktok")} />
      <SocialFacebookCard {...widgetProps("social-facebook")} />
      <SocialLinkedInCard {...widgetProps("social-linkedin")} />
      {showSlots
        ? EMPTY_SLOTS.map((slot) => (
            <span
              className="landing-board-empty"
              data-page-slot={slot}
              key={slot}
            />
          ))
        : null}
    </div>
  );
}
