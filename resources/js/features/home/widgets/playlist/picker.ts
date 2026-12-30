import { trackTitleFromFileName } from "@/features/home/widgets/music/picker";
import { pickFile, pickFiles } from "@/lib/dom/pickFile";
import { saveMedia } from "@/lib/storage/mediaStore";

const AUDIO_ACCEPT = ".mp3,.m4a,.ogg,audio/mpeg,audio/mp4,audio/ogg";

export type PickedPlaylistTrack = {
  uri: string;
  title: string;
};

export type PickedPlaylistCover = {
  uri: string;
};

export async function pickTracksAsync(): Promise<PickedPlaylistTrack[]> {
  const files = await pickFiles(AUDIO_ACCEPT);

  if (files.length === 0) {
    return [];
  }

  const uris = await Promise.all(files.map((file) => saveMedia(file)));
  const picked: PickedPlaylistTrack[] = [];

  files.forEach((file, index) => {
    const uri = uris[index] ?? "";

    if (uri !== "") {
      picked.push({ uri, title: trackTitleFromFileName(file.name) });
    }
  });

  return picked;
}

export async function pickPlaylistCoverAsync(): Promise<PickedPlaylistCover | null> {
  const file = await pickFile("image/*");

  if (!file) {
    return null;
  }

  const uri = await saveMedia(file);

  return uri === "" ? null : { uri };
}
