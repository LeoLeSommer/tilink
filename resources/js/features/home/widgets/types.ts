import type { AppleMusicWidgetData } from "@/features/home/widgets/apple-music/types";
import type { BandcampWidgetData } from "@/features/home/widgets/bandcamp/types";
import type { DeezerWidgetData } from "@/features/home/widgets/deezer/types";
import type { GalleryWidgetData } from "@/features/home/widgets/gallery/types";
import type { ImageWidgetData } from "@/features/home/widgets/image/types";
import type { LinkWidgetData } from "@/features/home/widgets/link/types";
import type { MusicWidgetData } from "@/features/home/widgets/music/types";
import type { PlaylistWidgetData } from "@/features/home/widgets/playlist/types";
import type { SpotifyWidgetData } from "@/features/home/widgets/spotify/types";
import type { TextWidgetData } from "@/features/home/widgets/text/types";
import type { VideoWidgetData } from "@/features/home/widgets/video/types";
import type { YoutubeWidgetData } from "@/features/home/widgets/youtube/types";

export type {
  BandcampItemType,
  BandcampWidgetData,
} from "@/features/home/widgets/bandcamp/types";
export type { AppleMusicWidgetData } from "@/features/home/widgets/apple-music/types";
export type { DeezerWidgetData } from "@/features/home/widgets/deezer/types";
export type { GalleryWidgetData } from "@/features/home/widgets/gallery/types";
export type { ImageWidgetData } from "@/features/home/widgets/image/types";
export type {
  LinkWidgetData,
  LinkWidgetImage,
} from "@/features/home/widgets/link/types";
export type { MusicWidgetData } from "@/features/home/widgets/music/types";
export type {
  PlaylistTrack,
  PlaylistWidgetData,
} from "@/features/home/widgets/playlist/types";
export type { SpotifyWidgetData } from "@/features/home/widgets/spotify/types";
export type { TextWidgetData } from "@/features/home/widgets/text/types";
export type { VideoWidgetData } from "@/features/home/widgets/video/types";
export type { YoutubeWidgetData } from "@/features/home/widgets/youtube/types";

export type HomeWidget =
  | TextWidgetData
  | LinkWidgetData
  | ImageWidgetData
  | GalleryWidgetData
  | VideoWidgetData
  | YoutubeWidgetData
  | BandcampWidgetData
  | SpotifyWidgetData
  | DeezerWidgetData
  | AppleMusicWidgetData
  | MusicWidgetData
  | PlaylistWidgetData;

export type WidgetType = HomeWidget["type"];

export type WidgetOfType<T extends WidgetType> = Extract<
  HomeWidget,
  { type: T }
>;

export type WidgetMap = Record<string, HomeWidget>;
