import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/components/ui/dialog", () => ({
  Dialog: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogTrigger: ({
    render,
    children,
  }: {
    render?: ReactNode;
    children?: ReactNode;
  }) => (
    <>
      {render}
      {children}
    </>
  ),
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
      premium: false,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import type { CardSize } from "@/features/home/helpers/gridLayout";
import { MusicDetailsForm } from "@/features/home/widgets/music/MusicDetailsDialog";
import { musicModel } from "@/features/home/widgets/music/model";
import { trackTitleFromFileName } from "@/features/home/widgets/music/picker";
import { formatTime } from "@/features/home/widgets/music/time";
import MusicToolbarActions from "@/features/home/widgets/music/MusicToolbarActions";
import MusicWidget from "@/features/home/widgets/music/MusicWidget";
import type { MusicWidgetData } from "@/features/home/widgets/music/types";
import Providers from "@/shared/components/Providers";

const track: MusicWidgetData = {
  type: "music",
  uri: "media:pages/1/track.mp3",
  title: "Night Drive",
  artist: "Nova",
  cover: "media:pages/1/cover.jpg",
};

function renderMusic(
  widget: MusicWidgetData,
  editing = false,
  size: CardSize = "2x2",
  locale: "en" | "fr" = "en",
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <MusicWidget
        accessibilityLabel="Music"
        cardId="card-5"
        contentHeight={200}
        contentWidth={200}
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
  widget: MusicWidgetData,
  locale: "en" | "fr" = "en",
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <MusicToolbarActions
        onChange={vi.fn()}
        onOpenOverlay={vi.fn()}
        onOpenUrlEditor={vi.fn()}
        onRequestFocusUrl={vi.fn()}
        size="2x2"
        widget={widget}
      />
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

describe("musicModel", () => {
  it("allows the three player sizes and defaults to 2x2", () => {
    expect(musicModel.sizes).toEqual(["2x2", "4x2", "4x4"]);
    expect(musicModel.defaultSize).toBe("2x2");
    expect(musicModel.toolbarWidth).toBe(280);
    expect(musicModel.add).toEqual({
      labelKey: "home.widgets.music.addLabel",
      hintKey: "home.widgets.music.addHint",
    });
    expect(musicModel.createData()).toEqual({ type: "music", uri: "" });
  });

  it("is always full bleed", () => {
    expect(musicModel.isFullBleed({ type: "music", uri: "" }, "2x2")).toBe(
      true,
    );
    expect(musicModel.isFullBleed(track, "4x4")).toBe(true);
  });

  it("compares every field", () => {
    expect(musicModel.equals(track, { ...track })).toBe(true);
    expect(musicModel.equals(track, { ...track, uri: "media:other.mp3" })).toBe(
      false,
    );
    expect(musicModel.equals(track, { ...track, title: "Other" })).toBe(false);
    expect(musicModel.equals(track, { ...track, artist: "Other" })).toBe(false);
    expect(musicModel.equals(track, { ...track, cover: undefined })).toBe(
      false,
    );
  });

  it("trims text fields and drops blank values", () => {
    const widget: MusicWidgetData = {
      type: "music",
      uri: "media:pages/1/track.mp3",
      title: "  Night Drive  ",
      artist: "   ",
      cover: " media:pages/1/cover.jpg ",
    };

    expect(musicModel.normalize(widget)).toEqual({
      type: "music",
      uri: "media:pages/1/track.mp3",
      title: "Night Drive",
      cover: "media:pages/1/cover.jpg",
    });

    const clean: MusicWidgetData = { ...track };

    expect(musicModel.normalize(clean)).toBe(clean);
  });

  it("validates optional fields and the 200 character cap", () => {
    expect(musicModel.validate({ type: "music", uri: "" })).toBe(true);
    expect(musicModel.validate(track)).toBe(true);
    expect(musicModel.validate({ type: "music", uri: 42 })).toBe(false);
    expect(musicModel.validate({ type: "music", uri: "", title: 42 })).toBe(
      false,
    );
    expect(
      musicModel.validate({
        type: "music",
        uri: "",
        title: "é".repeat(200),
      }),
    ).toBe(true);
    expect(
      musicModel.validate({
        type: "music",
        uri: "",
        title: "é".repeat(201),
      }),
    ).toBe(false);
    expect(musicModel.validate({ type: "music", uri: "", cover: 42 })).toBe(
      false,
    );
  });
});

describe("music helpers", () => {
  it("derives the title from the file name without its extension", () => {
    expect(trackTitleFromFileName("Night Drive.mp3")).toBe("Night Drive");
    expect(trackTitleFromFileName("archive.tar.ogg")).toBe("archive.tar");
    expect(trackTitleFromFileName("boucle.m4a")).toBe("boucle");
    expect(trackTitleFromFileName("noext")).toBe("noext");
    expect(trackTitleFromFileName("  spaced .mp3  ")).toBe("spaced");
    expect(trackTitleFromFileName(`${"a".repeat(250)}.mp3`)).toHaveLength(200);
  });

  it("formats playback times", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(65.7)).toBe("1:05");
    expect(formatTime(3599)).toBe("59:59");
    expect(formatTime(Number.NaN)).toBe("0:00");
    expect(formatTime(-1)).toBe("0:00");
  });
});

describe("MusicWidget", () => {
  it("shows visitor copy with no editor CTA when there is no track", () => {
    const markup = renderMusic({ type: "music", uri: "" });

    expect(markup).toContain("No music yet");
    expect(markup).not.toContain("Add a track");
    expect(markup).not.toContain("Pick an audio file from your library");
    expect(markup).not.toContain("lucide-circle-alert");
  });

  it("shows the owner empty state and hint while editing", () => {
    const markup = renderMusic({ type: "music", uri: "" }, true);

    expect(markup).toContain("Add a track");
    expect(markup).toContain("Pick an audio file from your library");
    expect(markup).not.toContain("No music yet");
  });

  it("renders the player, cover, title, artist and labelled controls", () => {
    const markup = renderMusic(track);

    expect(markup).toContain("<audio");
    expect(markup).toContain('src="https://media.example/pages/1/track.mp3"');
    expect(markup).toContain('preload="metadata"');
    expect(markup).not.toContain(" controls=");
    expect(markup).toContain("lucide-play");
    expect(markup).not.toContain("lucide-pause");
    expect(markup).toContain(">Night Drive<");
    expect(markup).toContain(">Nova<");
    expect(markup).toContain('<img alt=""');
    expect(markup).toContain('src="https://media.example/pages/1/cover.jpg"');
    expect(markup).toContain('aria-label="Play Night Drive"');
    expect(markup).toContain('aria-label="Playback position — Night Drive"');
    expect(markup).toContain('type="range"');
    expect(markup).toContain('data-slot="skeleton"');
    expect(buttonTag(markup, "Play Night Drive")).toContain('disabled=""');
  });

  it("renders the themed cover fallback when no cover is set", () => {
    const { cover: _cover, ...withoutCover } = track;
    const markup = renderMusic(withoutCover);

    expect(markup).not.toContain("<img");
    expect(markup).toContain("from-primary/15");
    expect(markup).toContain("lucide-music");
  });

  it("falls back to the untitled label in controls", () => {
    const { title: _title, artist: _artist, ...untitled } = track;
    const markup = renderMusic(untitled);

    expect(markup).toContain(">Untitled<");
    expect(markup).toContain('aria-label="Play Untitled"');
    expect(markup).not.toContain(">Nova<");
  });

  it("shows the time row at 4x2 and 4x4 but not at 2x2", () => {
    const compact = renderMusic(track, false, "2x2");
    const landscape = renderMusic(track, false, "4x2");
    const large = renderMusic(track, false, "4x4");

    expect(compact).not.toContain("0:00 / 0:00");
    expect(landscape).toContain("0:00 / 0:00");
    expect(large).toContain("0:00 / 0:00");
    expect(large).toContain("text-lg");
    expect(buttonTag(large, "Play Night Drive")).toContain("size-11");
    expect(buttonTag(landscape, "Play Night Drive")).toContain("size-9");
  });

  it("makes the player inert while editing", () => {
    const markup = renderMusic(track, true);

    expect(markup).toContain("inert");
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain(">Night Drive<");
  });

  it("renders the French player labels", () => {
    const markup = renderMusic(track, false, "2x2", "fr");

    expect(markup).toContain('aria-label="Lire Night Drive"');
    expect(markup).toContain('aria-label="Position de lecture — Night Drive"');
  });
});

describe("MusicToolbarActions", () => {
  it("offers to pick a track and disables details until a track exists", () => {
    const markup = renderToolbar({ type: "music", uri: "" });

    expect(markup).toContain('aria-label="Choose a track"');
    expect(buttonTag(markup, "Edit track details")).toContain('disabled=""');
    expect(markup).toContain("lucide-upload");
    expect(markup).toContain("lucide-pencil");
  });

  it("offers to replace the track and edit details once a track is set", () => {
    const markup = renderToolbar(track);

    expect(markup).toContain('aria-label="Replace track"');
    expect(buttonTag(markup, "Edit track details")).not.toContain(
      'disabled=""',
    );
  });

  it("renders the French action labels", () => {
    const markup = renderToolbar(track, "fr");

    expect(markup).toContain('aria-label="Remplacer le morceau"');
    expect(markup).toContain('aria-label="Modifier les détails du morceau"');
  });
});

describe("MusicDetailsForm", () => {
  function renderForm(widget: MusicWidgetData): string {
    return renderToStaticMarkup(
      <Providers locale="en">
        <MusicDetailsForm
          onApply={vi.fn()}
          onCancel={vi.fn()}
          widget={widget}
        />
      </Providers>,
    );
  }

  it("prefills the title, artist and cover and offers to remove the cover", () => {
    const markup = renderForm(track);

    expect(markup).toContain('id="music-title"');
    expect(markup).toContain('value="Night Drive"');
    expect(markup).toContain('maxLength="200"');
    expect(markup).toContain('value="Nova"');
    expect(markup).toContain("Replace cover");
    expect(markup).toContain("Remove cover");
    expect(markup).toContain("Cancel");
    expect(markup).toContain("Save");
  });

  it("offers to choose a cover when none is set", () => {
    const { cover: _cover, ...withoutCover } = track;
    const markup = renderForm(withoutCover);

    expect(markup).toContain("Choose a cover");
    expect(markup).not.toContain("Remove cover");
    expect(markup).toContain("lucide-music");
  });
});
