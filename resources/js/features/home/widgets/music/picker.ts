import { MUSIC_TEXT_MAX_LENGTH } from "@/features/home/widgets/music/model";
import { pickFile } from "@/lib/dom/pickFile";
import { saveMedia } from "@/lib/storage/mediaStore";

export type PickedTrack = {
  uri: string;
  title: string;
};

export type PickedCover = {
  uri: string;
};

export function trackTitleFromFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? name;
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;

  return Array.from(stem.trim()).slice(0, MUSIC_TEXT_MAX_LENGTH).join("");
}

export async function pickMusicAsync(): Promise<PickedTrack | null> {
  const file = await pickFile(".mp3,.m4a,.ogg,audio/mpeg,audio/mp4,audio/ogg");

  if (!file) {
    return null;
  }

  const uri = await saveMedia(file);

  return uri === "" ? null : { uri, title: trackTitleFromFileName(file.name) };
}

export async function pickMusicCoverAsync(): Promise<PickedCover | null> {
  const file = await pickFile("image/*");

  if (!file) {
    return null;
  }

  const uri = await saveMedia(file);

  return uri === "" ? null : { uri };
}
