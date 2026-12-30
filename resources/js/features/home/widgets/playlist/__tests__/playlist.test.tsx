import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pageState = vi.hoisted(() => ({ premium: false }));

vi.mock("@/shared/components/ui/dialog", () => ({
  Dialog: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogContent: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogDescription: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogFooter: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogTitle: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
  usePage: () => ({
    props: {
      auth: { user: null },
      mediaBaseUrl: "https://media.example",
      premium: pageState.premium,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import type { CardSize } from "@/features/home/helpers/gridLayout";
import PlaylistOverlay from "@/features/home/widgets/playlist/PlaylistOverlay";
import {
  appendPlaylistTracks,
  clampPlaylistIndex,
  FREE_PLAYLIST_TRACKS,
  movePlaylistTrack,
  nextPlaylistIndex,
  normalizePlaylistTrack,
  PLAYLIST_MAX_TRACKS,
  playlistTrackKeys,
  samePlaylistTrack,
} from "@/features/home/widgets/playlist/playlist";
import { playlistModel } from "@/features/home/widgets/playlist/model";
import PlaylistToolbarActions from "@/features/home/widgets/playlist/PlaylistToolbarActions";
import PlaylistWidget from "@/features/home/widgets/playlist/PlaylistWidget";
import type {
  PlaylistTrack,
  PlaylistWidgetData,
} from "@/features/home/widgets/playlist/types";
import Providers from "@/shared/components/Providers";

function tracks(count: number): PlaylistTrack[] {
  return Array.from({ length: count }, (_, index) => ({
    uri: `media:pages/1/track-${index}.mp3`,
    title: `Track ${index + 1}`,
    artist: "Nova",
  }));
}

const firstTrack: PlaylistWidgetData = {
  type: "playlist",
  tracks: [
    {
      uri: "media:pages/1/night-drive.mp3",
      title: "Night Drive",
      artist: "Nova",
      cover: "media:pages/1/cover.jpg",
    },
    { uri: "media:pages/1/second.mp3", title: "Second Wind" },
  ],
};

function renderPlaylist(
  widget: PlaylistWidgetData,
  editing = false,
  size: CardSize = "4x2",
  locale: "en" | "fr" = "en",
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <PlaylistWidget
        accessibilityLabel="Playlist"
        cardId="card-7"
        contentHeight={200}
        contentWidth={400}
        editing={editing}
        onChange={vi.fn()}
        placeholder=""
        size={size}
        widget={widget}
      />
    </Providers>,
  );
}

function renderToolbar(
  widget: PlaylistWidgetData,
  premium: boolean,
  locale: "en" | "fr" = "en",
): string {
  pageState.premium = premium;

  return renderToStaticMarkup(
    <Providers locale={locale}>
      <PlaylistToolbarActions
        onChange={vi.fn()}
        onOpenOverlay={vi.fn()}
        onOpenUrlEditor={vi.fn()}
        onRequestFocusUrl={vi.fn()}
        size="4x2"
        widget={widget}
      />
    </Providers>,
  );
}

function renderOverlay(
  widget: PlaylistWidgetData,
  premium: boolean,
  locale: "en" | "fr" = "en",
): string {
  pageState.premium = premium;

  return renderToStaticMarkup(
    <Providers locale={locale}>
      <PlaylistOverlay onChange={vi.fn()} onClose={vi.fn()} widget={widget} />
    </Providers>,
  );
}

function buttonTag(markup: string, label: string): string {
  const attr = `aria-label="${label}"`;
  const index = markup.indexOf(attr);

  expect(index).toBeGreaterThan(-1);

  const open = markup.lastIndexOf("<button", index);

  return markup.slice(open, markup.indexOf(">", open) + 1);
}

function buttonWithText(markup: string, text: string): string {
  const index = markup.indexOf(`>${text}<`);

  expect(index).toBeGreaterThan(-1);

  const open = markup.lastIndexOf("<button", index);

  return markup.slice(open, markup.indexOf(">", open) + 1);
}

function inputTag(markup: string, label: string): string {
  const attr = `aria-label="${label}"`;
  const index = markup.indexOf(attr);

  expect(index).toBeGreaterThan(-1);

  const open = markup.lastIndexOf("<input", index);

  return markup.slice(open, markup.indexOf(">", open) + 1);
}

describe("playlistModel", () => {
  it("allows the four list sizes and defaults to 4x2", () => {
    expect(playlistModel.sizes).toEqual(["2x2", "2x4", "4x2", "4x4"]);
    expect(playlistModel.defaultSize).toBe("4x2");
    expect(playlistModel.toolbarWidth).toBe(296);
    expect(playlistModel.add).toEqual({
      labelKey: "home.widgets.playlist.addLabel",
      hintKey: "home.widgets.playlist.addHint",
    });
    expect(playlistModel.createData()).toEqual({
      type: "playlist",
      tracks: [],
    });
  });

  it("is always full bleed", () => {
    expect(
      playlistModel.isFullBleed({ type: "playlist", tracks: [] }, "2x2"),
    ).toBe(true);
    expect(playlistModel.isFullBleed(firstTrack, "4x4")).toBe(true);
  });

  it("compares every track field and the track order", () => {
    expect(playlistModel.equals(firstTrack, { ...firstTrack })).toBe(true);
    expect(
      playlistModel.equals(firstTrack, {
        ...firstTrack,
        tracks: [...firstTrack.tracks].reverse(),
      }),
    ).toBe(false);
    expect(
      playlistModel.equals(firstTrack, {
        ...firstTrack,
        tracks: [{ ...firstTrack.tracks[0], title: "Other" }],
      }),
    ).toBe(false);
    expect(
      playlistModel.equals(firstTrack, {
        ...firstTrack,
        tracks: [{ ...firstTrack.tracks[0] }],
      }),
    ).toBe(false);
  });

  it("trims text fields and drops blank values", () => {
    const widget: PlaylistWidgetData = {
      type: "playlist",
      tracks: [
        {
          uri: "media:pages/1/track.mp3",
          title: "  Night Drive  ",
          artist: "   ",
          cover: " media:pages/1/cover.jpg ",
        },
      ],
    };

    expect(playlistModel.normalize(widget)).toEqual({
      type: "playlist",
      tracks: [
        {
          uri: "media:pages/1/track.mp3",
          title: "Night Drive",
          cover: "media:pages/1/cover.jpg",
        },
      ],
    });

    const clean: PlaylistWidgetData = { ...firstTrack };

    expect(playlistModel.normalize(clean)).toBe(clean);
  });

  it("validates track uris, optional fields and the 20 track cap", () => {
    expect(playlistModel.validate({ type: "playlist", tracks: [] })).toBe(true);
    expect(playlistModel.validate(firstTrack)).toBe(true);
    expect(
      playlistModel.validate({ type: "playlist", tracks: tracks(20) }),
    ).toBe(true);
    expect(
      playlistModel.validate({ type: "playlist", tracks: tracks(21) }),
    ).toBe(false);
    expect(playlistModel.validate({ type: "playlist", tracks: "nope" })).toBe(
      false,
    );
    expect(
      playlistModel.validate({
        type: "playlist",
        tracks: [{ uri: "  " }],
      }),
    ).toBe(false);
    expect(
      playlistModel.validate({
        type: "playlist",
        tracks: [{ uri: 42 }],
      }),
    ).toBe(false);
    expect(
      playlistModel.validate({
        type: "playlist",
        tracks: [
          {
            uri: "media:pages/1/track.mp3",
            title: "é".repeat(200),
            artist: "é".repeat(200),
            cover: "media:pages/1/cover.jpg",
          },
        ],
      }),
    ).toBe(true);
    expect(
      playlistModel.validate({
        type: "playlist",
        tracks: [{ uri: "media:pages/1/track.mp3", title: "é".repeat(201) }],
      }),
    ).toBe(false);
    expect(
      playlistModel.validate({
        type: "playlist",
        tracks: [{ uri: "media:pages/1/track.mp3", artist: 42 }],
      }),
    ).toBe(false);
    expect(
      playlistModel.validate({
        type: "playlist",
        tracks: [{ uri: "media:pages/1/track.mp3", cover: "" }],
      }),
    ).toBe(false);
    expect(
      playlistModel.validate({
        type: "playlist",
        tracks: [{ uri: "media:pages/1/track.mp3", cover: 42 }],
      }),
    ).toBe(false);
  });
});

describe("playlist helpers", () => {
  it("clamps the active index inside the track count", () => {
    expect(clampPlaylistIndex(0, 3)).toBe(0);
    expect(clampPlaylistIndex(-1, 3)).toBe(0);
    expect(clampPlaylistIndex(5, 3)).toBe(2);
    expect(clampPlaylistIndex(2, 0)).toBe(0);
  });

  it("stops after the last track instead of wrapping", () => {
    expect(nextPlaylistIndex(0, 3)).toBe(1);
    expect(nextPlaylistIndex(2, 3)).toBe(-1);
    expect(nextPlaylistIndex(0, 1)).toBe(-1);
    expect(nextPlaylistIndex(0, 0)).toBe(-1);
  });

  it("moves a track without mutating the previous list", () => {
    const list = ["a", "b", "c"];

    expect(movePlaylistTrack(list, 0, 1)).toEqual(["b", "a", "c"]);
    expect(movePlaylistTrack(list, 2, 1)).toEqual(["a", "c", "b"]);
    expect(list).toEqual(["a", "b", "c"]);
    expect(movePlaylistTrack(list, 0, 0)).toBe(list);
    expect(movePlaylistTrack(list, 0, 5)).toBe(list);
  });

  it("appends tracks up to the budget", () => {
    expect(appendPlaylistTracks(["a"], ["b", "c"])).toEqual(["a", "b", "c"]);
    expect(appendPlaylistTracks(["a"], [])).toEqual(["a"]);

    const full = Array.from({ length: 2 }, (_, index) => `${index}`);

    expect(appendPlaylistTracks(full, ["c"], 2)).toBe(full);
    expect(appendPlaylistTracks(["a", "b"], ["c", "d"], 3)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(FREE_PLAYLIST_TRACKS).toBe(3);
    expect(PLAYLIST_MAX_TRACKS).toBe(20);
  });

  it("compares and normalizes individual tracks", () => {
    const track: PlaylistTrack = {
      uri: "media:pages/1/track.mp3",
      title: "Night Drive",
    };

    expect(samePlaylistTrack(track, { ...track })).toBe(true);
    expect(samePlaylistTrack(track, { ...track, title: "Other" })).toBe(false);
    expect(samePlaylistTrack(track, { ...track, artist: "Nova" })).toBe(false);
    expect(samePlaylistTrack(track, { ...track, cover: "media:c.jpg" })).toBe(
      false,
    );
    expect(normalizePlaylistTrack(track)).toBe(track);
    expect(
      normalizePlaylistTrack({
        uri: "media:pages/1/track.mp3",
        title: "  Night Drive ",
        artist: " ",
      }),
    ).toEqual({ uri: "media:pages/1/track.mp3", title: "Night Drive" });
  });

  it("keys duplicate uris distinctly", () => {
    expect(
      playlistTrackKeys([
        { uri: "media:a.mp3" },
        { uri: "media:a.mp3" },
        { uri: "media:b.mp3" },
      ]),
    ).toEqual(["media:a.mp3#1", "media:a.mp3#2", "media:b.mp3#1"]);
  });
});

describe("PlaylistWidget", () => {
  it("shows visitor copy with no editor CTA when there are no tracks", () => {
    const markup = renderPlaylist({ type: "playlist", tracks: [] });

    expect(markup).toContain("No tracks yet");
    expect(markup).not.toContain("Add a playlist");
    expect(markup).not.toContain("Pick tracks from your library");
    expect(markup).not.toContain("<audio");
  });

  it("shows the owner empty state and opens the editor when editing", () => {
    const markup = renderPlaylist({ type: "playlist", tracks: [] }, true);

    expect(markup).toContain("Add a playlist");
    expect(markup).toContain("Pick tracks from your library");
    expect(markup).not.toContain("No tracks yet");
    expect(markup).toContain('aria-label="Add a playlist"');
  });

  it("renders the track list, controls and active row progress line", () => {
    const markup = renderPlaylist(firstTrack);

    expect(markup).toContain("<audio");
    expect(markup).toContain(
      'src="https://media.example/pages/1/night-drive.mp3"',
    );
    expect(markup).toContain('preload="metadata"');
    expect(markup).toContain(">Night Drive<");
    expect(markup).toContain(">Nova<");
    expect(markup).toContain(">Second Wind<");
    expect(markup).toContain('aria-label="Play Night Drive"');
    expect(markup).toContain('aria-label="Play Second Wind"');
    expect(markup).toContain("lucide-play");
    expect(markup).not.toContain("lucide-pause");
    expect(markup.match(/aria-current="true"/g)).toHaveLength(1);
    expect(markup).toContain("h-[3px]");
    expect(markup).toContain("min-h-11");
    expect(markup).toContain("line-clamp-1");
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('role="status"');
  });

  it("uses the untitled fallback and French labels", () => {
    const markup = renderPlaylist(
      {
        type: "playlist",
        tracks: [{ uri: "media:pages/1/track.mp3" }],
      },
      false,
      "2x2",
      "fr",
    );

    expect(markup).toContain(">Sans titre<");
    expect(markup).toContain('aria-label="Lire Sans titre"');
  });

  it("makes the list inert while editing", () => {
    const markup = renderPlaylist(firstTrack, true);

    expect(markup).toContain("inert");
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain(">Night Drive<");
  });

  it("renders a bounded scroll area instead of a tile grid", () => {
    const markup = renderPlaylist(
      { type: "playlist", tracks: tracks(20) },
      false,
      "4x4",
    );

    expect(markup).toContain("overflow-y-auto overscroll-contain");
    expect(markup.match(/line-clamp-1 text-sm/g)).toHaveLength(20);
  });
});

describe("PlaylistToolbarActions", () => {
  it("locks playlists above the free cap for free owners", () => {
    const markup = renderToolbar(
      { type: "playlist", tracks: tracks(FREE_PLAYLIST_TRACKS + 1) },
      false,
    );

    expect(markup).toContain('href="/premium"');
    expect(markup).toContain("lucide-lock");
    expect(buttonTag(markup, "Edit playlist")).toContain('disabled=""');
  });

  it("keeps playlists up to the free cap editable for free owners", () => {
    const markup = renderToolbar(
      { type: "playlist", tracks: tracks(FREE_PLAYLIST_TRACKS) },
      false,
    );

    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(buttonTag(markup, "Edit playlist")).not.toContain('disabled=""');
  });

  it("keeps twenty-track playlists editable for premium owners", () => {
    const markup = renderToolbar(
      { type: "playlist", tracks: tracks(PLAYLIST_MAX_TRACKS) },
      true,
      "fr",
    );

    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(buttonTag(markup, "Modifier la playlist")).not.toContain(
      'disabled=""',
    );
  });
});

describe("PlaylistOverlay", () => {
  it("shows the free cap note and disables adding at three tracks for free owners", () => {
    const markup = renderOverlay(
      { type: "playlist", tracks: tracks(FREE_PLAYLIST_TRACKS) },
      false,
    );

    expect(markup).toContain("Playlist tracks");
    expect(markup).toContain("Add, remove and reorder tracks");
    expect(markup).toContain("3 tracks");
    expect(markup).toContain("The free plan is limited to 3 tracks.");
    expect(markup).toContain('href="/premium"');
    expect(markup).toContain("lucide-lock");
    expect(buttonWithText(markup, "Add tracks")).toContain('disabled=""');
    expect(markup).toContain(">Done<");
  });

  it("keeps small free playlists editable without a cap note", () => {
    const markup = renderOverlay(
      { type: "playlist", tracks: tracks(2) },
      false,
    );

    expect(markup).not.toContain("The free plan is limited to 3 tracks.");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(buttonWithText(markup, "Add tracks")).not.toContain('disabled=""');
  });

  it("has no cap note for premium owners but stops adding at twenty tracks", () => {
    const editable = renderOverlay(
      { type: "playlist", tracks: tracks(3) },
      true,
    );

    expect(editable).not.toContain("The free plan is limited to 3 tracks.");
    expect(buttonWithText(editable, "Add tracks")).not.toContain('disabled=""');

    const full = renderOverlay(
      { type: "playlist", tracks: tracks(PLAYLIST_MAX_TRACKS) },
      true,
    );

    expect(full).toContain("20 tracks");
    expect(full).not.toContain('href="/premium"');
    expect(buttonWithText(full, "Add tracks")).toContain('disabled=""');
  });

  it("renders labelled row controls for title, artist, cover, drag and removal", () => {
    const markup = renderOverlay(firstTrack, true);

    expect(markup).toContain('aria-label="Title — Night Drive"');
    expect(markup).toContain('aria-label="Artist — Night Drive"');
    expect(markup).toContain('aria-label="Choose a cover — Night Drive"');
    expect(markup).toContain('aria-label="Drag to reorder — Night Drive"');
    expect(markup).toContain('aria-label="Remove track — Night Drive"');
    expect(markup).toContain('value="Night Drive"');
    expect(markup).toContain('value="Nova"');
    expect(markup).toContain('maxLength="200"');
    expect(markup).toContain('placeholder="Title (optional)"');
    expect(markup).toContain('placeholder="Artist (optional)"');
    expect(markup).toContain("lucide-grip-vertical");
    expect(markup).toContain("lucide-trash-2");
    expect(markup).toContain("lucide-plus");
    expect(markup).toContain("from-primary/15");
    expect(markup).toContain("min-h-0 flex-1 overflow-y-auto pr-1 pb-1");
  });

  it("shows the owner hint when the playlist is empty", () => {
    const markup = renderOverlay({ type: "playlist", tracks: [] }, false);

    expect(markup).toContain("0 tracks");
    expect(markup).toContain("Pick tracks from your library");
  });

  it("uses the singular track count for a single track", () => {
    const markup = renderOverlay(
      { type: "playlist", tracks: tracks(1) },
      false,
    );

    expect(markup).toContain("1 track");
    expect(markup).not.toContain("1 tracks");
  });

  it("disables every row control for a downgraded locked playlist", () => {
    const markup = renderOverlay(
      { type: "playlist", tracks: tracks(PLAYLIST_MAX_TRACKS) },
      false,
    );

    expect(markup).toContain("The free plan is limited to 3 tracks.");
    expect(markup).toContain('href="/premium"');
    expect(buttonWithText(markup, "Add tracks")).toContain('disabled=""');
    expect(inputTag(markup, "Title — Track 1")).toContain('disabled=""');
    expect(inputTag(markup, "Artist — Track 1")).toContain('disabled=""');
    expect(buttonTag(markup, "Remove track — Track 1")).toContain(
      'disabled=""',
    );
    expect(buttonTag(markup, "Drag to reorder — Track 1")).toContain(
      'disabled=""',
    );
  });

  it("renders the French overlay copy", () => {
    const markup = renderOverlay(
      { type: "playlist", tracks: tracks(FREE_PLAYLIST_TRACKS) },
      false,
      "fr",
    );

    expect(markup).toContain("Morceaux de la playlist");
    expect(markup).toContain("Ajouter des morceaux");
    expect(markup).toContain("L’offre gratuite est limitée à 3 morceaux.");
    expect(markup).toContain("Terminé");
  });
});
