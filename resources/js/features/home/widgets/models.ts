import { appleMusicModel } from "@/features/home/widgets/apple-music/model";
import { bandcampModel } from "@/features/home/widgets/bandcamp/model";
import { deezerModel } from "@/features/home/widgets/deezer/model";
import type { WidgetModel } from "@/features/home/widgets/definition";
import { galleryModel } from "@/features/home/widgets/gallery/model";
import { imageModel } from "@/features/home/widgets/image/model";
import { linkModel } from "@/features/home/widgets/link/model";
import { musicModel } from "@/features/home/widgets/music/model";
import { playlistModel } from "@/features/home/widgets/playlist/model";
import { spotifyModel } from "@/features/home/widgets/spotify/model";
import { textModel } from "@/features/home/widgets/text/model";
import type {
  HomeWidget,
  WidgetOfType,
  WidgetType,
} from "@/features/home/widgets/types";
import { videoModel } from "@/features/home/widgets/video/model";
import { youtubeModel } from "@/features/home/widgets/youtube/model";

type WidgetModelMap = { [K in WidgetType]: WidgetModel<WidgetOfType<K>> };

export const WIDGET_MODELS: WidgetModelMap = {
  text: textModel,
  link: linkModel,
  image: imageModel,
  gallery: galleryModel,
  video: videoModel,
  youtube: youtubeModel,
  bandcamp: bandcampModel,
  spotify: spotifyModel,
  deezer: deezerModel,
  apple_music: appleMusicModel,
  music: musicModel,
  playlist: playlistModel,
};

export const WIDGET_MODEL_ORDER: readonly WidgetType[] = [
  "text",
  "link",
  "image",
  "gallery",
  "video",
  "youtube",
  "bandcamp",
  "spotify",
  "deezer",
  "apple_music",
  "music",
  "playlist",
];

export function getWidgetModel<T extends HomeWidget>(
  widget: T,
): WidgetModel<T> {
  return WIDGET_MODELS[widget.type] as unknown as WidgetModel<T>;
}
