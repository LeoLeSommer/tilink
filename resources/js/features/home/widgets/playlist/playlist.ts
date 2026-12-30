import type { PlaylistTrack } from "@/features/home/widgets/playlist/types";

export const PLAYLIST_MAX_TRACKS = 20;
export const FREE_PLAYLIST_TRACKS = 3;

export function clampPlaylistIndex(index: number, count: number): number {
  if (count <= 0) {
    return 0;
  }

  return Math.min(Math.max(index, 0), count - 1);
}

export function nextPlaylistIndex(index: number, count: number): number {
  if (count <= 0) {
    return -1;
  }

  const next = index + 1;

  return next < count ? next : -1;
}

export function movePlaylistTrack<T>(
  tracks: T[],
  from: number,
  to: number,
): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= tracks.length ||
    to >= tracks.length
  ) {
    return tracks;
  }

  const next = [...tracks];
  const [moved] = next.splice(from, 1);

  if (moved === undefined) {
    return tracks;
  }

  next.splice(to, 0, moved);

  return next;
}

export function appendPlaylistTracks<T>(
  tracks: T[],
  additions: T[],
  max = PLAYLIST_MAX_TRACKS,
): T[] {
  const budget = Math.max(0, max - tracks.length);

  if (budget === 0 || additions.length === 0) {
    return tracks;
  }

  return [...tracks, ...additions.slice(0, budget)];
}

export function samePlaylistTrack(
  first: PlaylistTrack,
  second: PlaylistTrack,
): boolean {
  return (
    first.uri === second.uri &&
    first.title === second.title &&
    first.artist === second.artist &&
    first.cover === second.cover
  );
}

function normalizeText(value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed === undefined || trimmed === "" ? undefined : trimmed;
}

export function normalizePlaylistTrack(track: PlaylistTrack): PlaylistTrack {
  const title = normalizeText(track.title);
  const artist = normalizeText(track.artist);
  const cover = normalizeText(track.cover);

  if (
    title === track.title &&
    artist === track.artist &&
    cover === track.cover
  ) {
    return track;
  }

  const next: PlaylistTrack = { uri: track.uri };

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
}

export function playlistTrackKeys(tracks: readonly PlaylistTrack[]): string[] {
  const occurrences = new Map<string, number>();

  return tracks.map((track) => {
    const occurrence = (occurrences.get(track.uri) ?? 0) + 1;

    occurrences.set(track.uri, occurrence);

    return `${track.uri}#${occurrence}`;
  });
}
