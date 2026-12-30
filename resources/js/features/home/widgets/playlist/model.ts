import type { WidgetModel } from "@/features/home/widgets/definition";
import {
  normalizePlaylistTrack,
  PLAYLIST_MAX_TRACKS,
  samePlaylistTrack,
} from "@/features/home/widgets/playlist/playlist";
import type {
  PlaylistTrack,
  PlaylistWidgetData,
} from "@/features/home/widgets/playlist/types";

const PLAYLIST_CARD_SIZES = ["2x2", "2x4", "4x2", "4x4"] as const;

export const PLAYLIST_TEXT_MAX_LENGTH = 200;

function isOptionalText(value: unknown): boolean {
  return (
    value === undefined ||
    (typeof value === "string" &&
      Array.from(value).length <= PLAYLIST_TEXT_MAX_LENGTH)
  );
}

function isPlaylistTrack(value: unknown): value is PlaylistTrack {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const track = value as Record<string, unknown>;

  return (
    typeof track.uri === "string" &&
    track.uri.trim() !== "" &&
    isOptionalText(track.title) &&
    isOptionalText(track.artist) &&
    (track.cover === undefined ||
      (typeof track.cover === "string" && track.cover.trim() !== ""))
  );
}

export const playlistModel: WidgetModel<PlaylistWidgetData> = {
  type: "playlist",
  sizes: PLAYLIST_CARD_SIZES,
  defaultSize: "4x2",
  toolbarWidth: 296,
  add: {
    labelKey: "home.widgets.playlist.addLabel",
    hintKey: "home.widgets.playlist.addHint",
  },
  createData: () => ({ type: "playlist", tracks: [] }),
  equals: (first, second) =>
    first.tracks.length === second.tracks.length &&
    first.tracks.every((track, index) => {
      const other = second.tracks[index];

      return other !== undefined && samePlaylistTrack(track, other);
    }),
  normalize: (widget) => {
    const tracks = widget.tracks.map(normalizePlaylistTrack);

    if (tracks.every((track, index) => track === widget.tracks[index])) {
      return widget;
    }

    return { ...widget, tracks };
  },
  validate: (value): value is PlaylistWidgetData =>
    value.type === "playlist" &&
    Array.isArray(value.tracks) &&
    value.tracks.length <= PLAYLIST_MAX_TRACKS &&
    value.tracks.every(isPlaylistTrack),
  isFullBleed: () => true,
};
