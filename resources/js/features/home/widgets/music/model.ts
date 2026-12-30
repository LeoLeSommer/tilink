import type { WidgetModel } from "@/features/home/widgets/definition";
import type { MusicWidgetData } from "@/features/home/widgets/music/types";

const MUSIC_CARD_SIZES = ["2x2", "4x2", "4x4"] as const;

export const MUSIC_TEXT_MAX_LENGTH = 200;

function normalizeText(value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed === undefined || trimmed === "" ? undefined : trimmed;
}

function isOptionalText(value: unknown): boolean {
  return (
    value === undefined ||
    (typeof value === "string" &&
      Array.from(value).length <= MUSIC_TEXT_MAX_LENGTH)
  );
}

export const musicModel: WidgetModel<MusicWidgetData> = {
  type: "music",
  sizes: MUSIC_CARD_SIZES,
  defaultSize: "2x2",
  toolbarWidth: 280,
  add: {
    labelKey: "home.widgets.music.addLabel",
    hintKey: "home.widgets.music.addHint",
  },
  createData: () => ({ type: "music", uri: "" }),
  equals: (first, second) =>
    first.uri === second.uri &&
    first.title === second.title &&
    first.artist === second.artist &&
    first.cover === second.cover,
  normalize: (widget) => {
    const title = normalizeText(widget.title);
    const artist = normalizeText(widget.artist);
    const cover = normalizeText(widget.cover);

    if (
      title === widget.title &&
      artist === widget.artist &&
      cover === widget.cover
    ) {
      return widget;
    }

    const next: MusicWidgetData = { type: "music", uri: widget.uri };

    if (title !== undefined) {
      next.title = title;
    }

    if (artist !== undefined) {
      next.artist = artist;
    }

    if (cover !== undefined) {
      next.cover = cover;
    }

    return next;
  },
  validate: (value): value is MusicWidgetData =>
    value.type === "music" &&
    typeof value.uri === "string" &&
    isOptionalText(value.title) &&
    isOptionalText(value.artist) &&
    (value.cover === undefined || typeof value.cover === "string"),
  isFullBleed: () => true,
};
