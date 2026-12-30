import { appleMusicDefinition } from "@/features/home/widgets/apple-music/definition";
import { bandcampDefinition } from "@/features/home/widgets/bandcamp/definition";
import { deezerDefinition } from "@/features/home/widgets/deezer/definition";
import type { WidgetDefinition } from "@/features/home/widgets/definition";
import { galleryDefinition } from "@/features/home/widgets/gallery/definition";
import { imageDefinition } from "@/features/home/widgets/image/definition";
import { linkDefinition } from "@/features/home/widgets/link/definition";
import { WIDGET_MODEL_ORDER } from "@/features/home/widgets/models";
import { musicDefinition } from "@/features/home/widgets/music/definition";
import { playlistDefinition } from "@/features/home/widgets/playlist/definition";
import { spotifyDefinition } from "@/features/home/widgets/spotify/definition";
import { textDefinition } from "@/features/home/widgets/text/definition";
import type {
  HomeWidget,
  WidgetOfType,
  WidgetType,
} from "@/features/home/widgets/types";
import { videoDefinition } from "@/features/home/widgets/video/definition";
import { youtubeDefinition } from "@/features/home/widgets/youtube/definition";

type WidgetDefinitionMap = {
  [K in WidgetType]: WidgetDefinition<WidgetOfType<K>>;
};

const WIDGET_DEFINITIONS: WidgetDefinitionMap = {
  text: textDefinition,
  link: linkDefinition,
  image: imageDefinition,
  gallery: galleryDefinition,
  video: videoDefinition,
  youtube: youtubeDefinition,
  bandcamp: bandcampDefinition,
  spotify: spotifyDefinition,
  deezer: deezerDefinition,
  apple_music: appleMusicDefinition,
  music: musicDefinition,
  playlist: playlistDefinition,
};

export function getWidgetDefinition<T extends HomeWidget>(
  widget: T,
): WidgetDefinition<T> {
  return WIDGET_DEFINITIONS[widget.type] as unknown as WidgetDefinition<T>;
}

export const WIDGET_CATALOG = WIDGET_MODEL_ORDER.map(
  (type) => WIDGET_DEFINITIONS[type],
);

export type WidgetGroup = {
  id: string;
  labelKey: string;
  types: readonly WidgetType[];
  expanded?: boolean;
};

export const WIDGET_GROUPS: readonly WidgetGroup[] = [
  {
    id: "essentials",
    labelKey: "home.widgets.groups.essentials",
    types: ["text", "link"],
    expanded: true,
  },
  {
    id: "images",
    labelKey: "home.widgets.groups.images",
    types: ["image", "gallery"],
  },
  {
    id: "video",
    labelKey: "home.widgets.groups.video",
    types: ["video", "youtube"],
  },
  {
    id: "music",
    labelKey: "home.widgets.groups.music",
    types: [
      "bandcamp",
      "spotify",
      "deezer",
      "apple_music",
      "music",
      "playlist",
    ],
  },
];
