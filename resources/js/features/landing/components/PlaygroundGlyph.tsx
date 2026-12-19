"use client";

import {
  Image as ImageIcon,
  Images,
  Link2,
  ListMusic,
  Type,
  type LucideIcon,
} from "lucide-react";

import type { PlaygroundWidgetType } from "../helpers/playground";

const ICONS: Record<PlaygroundWidgetType, LucideIcon> = {
  text: Type,
  link: Link2,
  image: ImageIcon,
  spotify: ListMusic,
  gallery: Images,
};

const CLASSES: Record<PlaygroundWidgetType, string> = {
  text: "landing-wico landing-wico-text",
  link: "landing-wico landing-wico-link",
  image: "landing-wico landing-wico-pic",
  spotify: "landing-wico landing-wico-spotify",
  gallery: "landing-wico landing-wico-pic",
};

export default function PlaygroundGlyph({
  className,
  type,
}: {
  className?: string;
  type: PlaygroundWidgetType;
}) {
  const Icon = ICONS[type];

  return (
    <span
      aria-hidden="true"
      className={[CLASSES[type], className ?? ""].filter(Boolean).join(" ")}
    >
      <Icon />
    </span>
  );
}
