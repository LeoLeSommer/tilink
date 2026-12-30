import { appleMusicModel } from "@/features/home/widgets/apple-music/model";
import { bandcampModel } from "@/features/home/widgets/bandcamp/model";
import { deezerModel } from "@/features/home/widgets/deezer/model";
import { imageModel } from "@/features/home/widgets/image/model";
import { linkModel } from "@/features/home/widgets/link/model";
import {
  WIDGET_MODEL_ORDER,
  WIDGET_MODELS,
} from "@/features/home/widgets/models";
import { spotifyModel } from "@/features/home/widgets/spotify/model";
import { textModel } from "@/features/home/widgets/text/model";
import { videoModel } from "@/features/home/widgets/video/model";
import { youtubeModel } from "@/features/home/widgets/youtube/model";

describe("WIDGET_MODELS", () => {
  it("registers the widget types in catalog order", () => {
    expect(Object.keys(WIDGET_MODELS)).toEqual(WIDGET_MODEL_ORDER);
    expect(WIDGET_MODEL_ORDER).toEqual([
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
    ]);
  });

  it("provides a label and a hint for every type", () => {
    for (const model of Object.values(WIDGET_MODELS)) {
      expect(model.add.labelKey).not.toBe("");
      expect(model.add.hintKey).not.toBe("");
    }
  });
});

describe("widget model sizes and widths", () => {
  it("restricts link widgets to their allowed sizes", () => {
    expect(linkModel.sizes).toEqual(["1x1", "2x2", "2x4", "4x2"]);
    expect(linkModel.toolbarWidth).toBe(336);
  });

  it("restricts text widgets to their allowed sizes", () => {
    expect(textModel.sizes).toEqual(["2x2", "2x4", "4x2", "4x4"]);
    expect(textModel.toolbarWidth).toBe(244);
  });

  it("restricts image widgets to their allowed sizes", () => {
    expect(imageModel.sizes).toEqual(["2x2", "2x4", "4x2", "4x4"]);
    expect(imageModel.toolbarWidth).toBe(280);
  });

  it("restricts video and YouTube widgets to their allowed sizes", () => {
    const sizes = ["2x2", "4x2", "4x4"];

    expect(videoModel.sizes).toEqual(sizes);
    expect(videoModel.toolbarWidth).toBe(280);
    expect(youtubeModel.sizes).toEqual(sizes);
    expect(youtubeModel.toolbarWidth).toBe(252);
  });

  it("restricts Bandcamp widgets to their allowed sizes", () => {
    expect(bandcampModel.sizes).toEqual(["2x2", "2x4", "4x2", "4x4"]);
    expect(bandcampModel.toolbarWidth).toBe(296);
  });

  it("restricts Spotify widgets to full-width sizes", () => {
    expect(spotifyModel.sizes).toEqual(["4x2", "4x4"]);
    expect(spotifyModel.toolbarWidth).toBe(208);
    expect(spotifyModel.defaultSize).toBe("4x4");
  });

  it("restricts Deezer widgets to their allowed sizes", () => {
    expect(deezerModel.sizes).toEqual(["2x2", "4x2", "2x4", "4x4"]);
    expect(deezerModel.toolbarWidth).toBe(208);
    expect(deezerModel.defaultSize).toBe("4x4");
  });

  it("restricts Apple Music widgets to their allowed sizes", () => {
    expect(appleMusicModel.sizes).toEqual(["4x4"]);
    expect(appleMusicModel.toolbarWidth).toBe(208);
    expect(appleMusicModel.defaultSize).toBe("4x4");
  });
});

describe("widget model defaults", () => {
  it("creates empty data for every type", () => {
    expect(textModel.createData()).toEqual({ type: "text", text: "" });
    expect(linkModel.createData()).toEqual({
      type: "link",
      url: "",
      label: "",
    });
    expect(imageModel.createData()).toEqual({
      type: "image",
      uri: "",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      aspectRatio: 1,
    });
    expect(videoModel.createData()).toEqual({
      type: "video",
      uri: "",
      loop: false,
    });
    expect(youtubeModel.createData()).toEqual({ type: "youtube", url: "" });
    expect(bandcampModel.createData()).toEqual({
      type: "bandcamp",
      url: "",
      itemId: "",
      itemType: "album",
    });
    expect(spotifyModel.createData()).toEqual({ type: "spotify", url: "" });
    expect(deezerModel.createData()).toEqual({ type: "deezer", url: "" });
    expect(appleMusicModel.createData()).toEqual({
      type: "apple_music",
      url: "",
    });
  });

  it("focuses the URL field only when creating a link", () => {
    expect(linkModel.focusOnCreate).toBe(true);
    expect(textModel.focusOnCreate).toBeUndefined();
    expect(imageModel.focusOnCreate).toBeUndefined();
    expect(videoModel.focusOnCreate).toBeUndefined();
    expect(youtubeModel.focusOnCreate).toBeUndefined();
    expect(bandcampModel.focusOnCreate).toBeUndefined();
    expect(spotifyModel.focusOnCreate).toBeUndefined();
    expect(deezerModel.focusOnCreate).toBeUndefined();
    expect(appleMusicModel.focusOnCreate).toBeUndefined();
  });

  it("opens the URL editor for empty YouTube, Bandcamp, Spotify, and Deezer widgets", () => {
    expect(
      youtubeModel.autoOpenUrlEditor?.({ type: "youtube", url: "" }, "2x2"),
    ).toBe(true);
    expect(
      youtubeModel.autoOpenUrlEditor?.(
        { type: "youtube", url: "https://youtu.be/dQw4w9WgXcQ" },
        "2x2",
      ),
    ).toBe(false);
    expect(
      bandcampModel.autoOpenUrlEditor?.(
        {
          type: "bandcamp",
          url: "",
          itemId: "",
          itemType: "album",
        },
        "2x2",
      ),
    ).toBe(true);
    expect(
      spotifyModel.autoOpenUrlEditor?.({ type: "spotify", url: "" }, "4x4"),
    ).toBe(true);
    expect(
      spotifyModel.autoOpenUrlEditor?.(
        {
          type: "spotify",
          url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
        },
        "4x4",
      ),
    ).toBe(false);
    expect(
      deezerModel.autoOpenUrlEditor?.({ type: "deezer", url: "" }, "4x4"),
    ).toBe(true);
    expect(
      deezerModel.autoOpenUrlEditor?.(
        { type: "deezer", url: "https://www.deezer.com/fr/track/3135556" },
        "4x4",
      ),
    ).toBe(false);
    expect(
      appleMusicModel.autoOpenUrlEditor?.(
        { type: "apple_music", url: "" },
        "4x4",
      ),
    ).toBe(true);
    expect(
      appleMusicModel.autoOpenUrlEditor?.(
        {
          type: "apple_music",
          url: "https://music.apple.com/fr/album/random-access-memories/617154241",
        },
        "4x4",
      ),
    ).toBe(false);
    expect(linkModel.autoOpenUrlEditor).toBeUndefined();
    expect(imageModel.autoOpenUrlEditor).toBeUndefined();
  });

  it("defines which widgets are full bleed", () => {
    expect(textModel.isFullBleed({ type: "text", text: "" }, "2x2")).toBe(
      false,
    );
    expect(
      linkModel.isFullBleed(
        { type: "link", url: "https://expo.dev", label: "" },
        "1x1",
      ),
    ).toBe(true);
    expect(
      linkModel.isFullBleed(
        { type: "link", url: "https://expo.dev", label: "" },
        "2x2",
      ),
    ).toBe(false);
    expect(videoModel.isFullBleed({ type: "video", uri: "" }, "2x2")).toBe(
      true,
    );
    expect(
      imageModel.isFullBleed(
        {
          type: "image",
          uri: "",
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          aspectRatio: 1,
        },
        "2x2",
      ),
    ).toBe(true);
    expect(youtubeModel.isFullBleed({ type: "youtube", url: "" }, "2x2")).toBe(
      true,
    );
    expect(
      bandcampModel.isFullBleed(
        { type: "bandcamp", url: "", itemId: "", itemType: "album" },
        "2x2",
      ),
    ).toBe(true);
    expect(spotifyModel.isFullBleed({ type: "spotify", url: "" }, "4x4")).toBe(
      true,
    );
    expect(deezerModel.isFullBleed({ type: "deezer", url: "" }, "4x4")).toBe(
      true,
    );
    expect(
      appleMusicModel.isFullBleed({ type: "apple_music", url: "" }, "4x4"),
    ).toBe(true);
  });
});

describe("widget model equality", () => {
  const image = {
    uri: "https://example.com/cover.png",
    scale: 1.5,
    offsetX: 0.1,
    offsetY: -0.2,
  };

  it("compares text content", () => {
    expect(
      textModel.equals(
        { type: "text", text: "A" },
        { type: "text", text: "A" },
      ),
    ).toBe(true);
    expect(
      textModel.equals(
        { type: "text", text: "A" },
        { type: "text", text: "B" },
      ),
    ).toBe(false);
  });

  it("compares link fields including the image", () => {
    const first = {
      type: "link" as const,
      url: "https://expo.dev",
      label: "Expo",
      image,
    };

    expect(linkModel.equals(first, { ...first, image: { ...image } })).toBe(
      true,
    );
    expect(linkModel.equals(first, { ...first, label: "Docs" })).toBe(false);
    expect(linkModel.equals(first, { ...first, image: undefined })).toBe(false);
  });

  it("compares image fields", () => {
    const first = {
      type: "image" as const,
      uri: "file://photo.png",
      scale: 1.5,
      offsetX: 0.1,
      offsetY: -0.2,
      aspectRatio: 1.5,
    };

    expect(imageModel.equals(first, { ...first })).toBe(true);
    expect(imageModel.equals(first, { ...first, scale: 2 })).toBe(false);
    expect(imageModel.equals(first, { ...first, offsetX: 0 })).toBe(false);
    expect(imageModel.equals(first, { ...first, aspectRatio: 1 })).toBe(false);
  });

  it("compares video and YouTube fields", () => {
    expect(
      videoModel.equals(
        { type: "video", uri: "file://a.mp4" },
        { type: "video", uri: "file://a.mp4" },
      ),
    ).toBe(true);
    expect(
      videoModel.equals(
        { type: "video", uri: "file://a.mp4" },
        { type: "video", uri: "file://b.mp4" },
      ),
    ).toBe(false);
    expect(
      videoModel.equals(
        { type: "video", uri: "file://a.mp4", loop: false },
        { type: "video", uri: "file://a.mp4", loop: true },
      ),
    ).toBe(false);
    expect(
      youtubeModel.equals(
        { type: "youtube", url: "https://youtu.be/a" },
        { type: "youtube", url: "https://youtu.be/a" },
      ),
    ).toBe(true);
    expect(
      youtubeModel.equals(
        { type: "youtube", url: "https://youtu.be/a" },
        { type: "youtube", url: "https://youtu.be/b" },
      ),
    ).toBe(false);
  });

  it("compares Bandcamp fields", () => {
    expect(
      bandcampModel.equals(
        {
          type: "bandcamp",
          url: "https://artist.bandcamp.com/album/a",
          itemId: "1",
          itemType: "album",
        },
        {
          type: "bandcamp",
          url: "https://artist.bandcamp.com/album/a",
          itemId: "1",
          itemType: "album",
        },
      ),
    ).toBe(true);
    expect(
      bandcampModel.equals(
        {
          type: "bandcamp",
          url: "https://artist.bandcamp.com/album/a",
          itemId: "1",
          itemType: "album",
        },
        {
          type: "bandcamp",
          url: "https://artist.bandcamp.com/album/a",
          itemId: "1",
          itemType: "track",
        },
      ),
    ).toBe(false);
  });

  it("compares Spotify fields", () => {
    expect(
      spotifyModel.equals(
        { type: "spotify", url: "https://open.spotify.com/playlist/a" },
        { type: "spotify", url: "https://open.spotify.com/playlist/a" },
      ),
    ).toBe(true);
    expect(
      spotifyModel.equals(
        { type: "spotify", url: "https://open.spotify.com/playlist/a" },
        { type: "spotify", url: "https://open.spotify.com/playlist/b" },
      ),
    ).toBe(false);
  });

  it("compares Deezer fields", () => {
    expect(
      deezerModel.equals(
        { type: "deezer", url: "https://www.deezer.com/track/3135556" },
        { type: "deezer", url: "https://www.deezer.com/track/3135556" },
      ),
    ).toBe(true);
    expect(
      deezerModel.equals(
        { type: "deezer", url: "https://www.deezer.com/track/3135556" },
        { type: "deezer", url: "https://www.deezer.com/track/3135557" },
      ),
    ).toBe(false);
  });
  it("compares Apple Music fields", () => {
    expect(
      appleMusicModel.equals(
        {
          type: "apple_music",
          url: "https://music.apple.com/fr/album/x/617154241",
        },
        {
          type: "apple_music",
          url: "https://music.apple.com/fr/album/x/617154241",
        },
      ),
    ).toBe(true);
    expect(
      appleMusicModel.equals(
        {
          type: "apple_music",
          url: "https://music.apple.com/fr/album/x/617154241",
        },
        {
          type: "apple_music",
          url: "https://music.apple.com/fr/album/x/617154242",
        },
      ),
    ).toBe(false);
  });
});

describe("widget model validation", () => {
  it("validates text widgets", () => {
    expect(textModel.validate({ type: "text", text: "Hello" })).toBe(true);
    expect(textModel.validate({ type: "text" })).toBe(false);
    expect(textModel.validate({ type: "video", text: "Hello" })).toBe(false);
  });

  it("validates link widgets", () => {
    const image = { uri: "file://icon.png", scale: 1, offsetX: 0, offsetY: 0 };

    expect(
      linkModel.validate({
        type: "link",
        url: "https://expo.dev",
        label: "Expo",
        image,
      }),
    ).toBe(true);
    expect(linkModel.validate({ type: "link", url: "https://expo.dev" })).toBe(
      false,
    );
    expect(
      linkModel.validate({
        type: "link",
        url: "https://expo.dev",
        label: "Expo",
        image: { uri: "file://icon.png" },
      }),
    ).toBe(false);
  });

  it("validates video widgets", () => {
    expect(videoModel.validate({ type: "video", uri: "file://clip.mp4" })).toBe(
      true,
    );
    expect(
      videoModel.validate({
        type: "video",
        uri: "file://clip.mp4",
        loop: true,
      }),
    ).toBe(true);
    expect(
      videoModel.validate({
        type: "video",
        uri: "file://clip.mp4",
        loop: "yes",
      }),
    ).toBe(false);
    expect(videoModel.validate({ type: "video" })).toBe(false);
  });

  it("validates image widgets", () => {
    const image = {
      type: "image",
      uri: "file://photo.png",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      aspectRatio: 1.5,
    };

    expect(imageModel.validate(image)).toBe(true);
    expect(imageModel.validate({ ...image, alt: "A sunset" })).toBe(true);
    expect(imageModel.validate({ ...image, alt: 42 })).toBe(false);
    expect(imageModel.validate({ ...image, aspectRatio: 0 })).toBe(false);
    expect(imageModel.validate({ ...image, scale: Number.NaN })).toBe(false);
    expect(imageModel.validate({ ...image, uri: 42 })).toBe(false);
  });

  it("validates YouTube widgets", () => {
    expect(
      youtubeModel.validate({ type: "youtube", url: "https://youtu.be/a" }),
    ).toBe(true);
    expect(youtubeModel.validate({ type: "youtube", url: 42 })).toBe(false);
  });

  it("validates Bandcamp widgets", () => {
    expect(
      bandcampModel.validate({
        type: "bandcamp",
        url: "https://artist.bandcamp.com/album/slug",
        itemId: "42",
        itemType: "album",
      }),
    ).toBe(true);
    expect(
      bandcampModel.validate({
        type: "bandcamp",
        url: "https://artist.bandcamp.com/album/slug",
        itemId: 42,
        itemType: "album",
      }),
    ).toBe(false);
    expect(
      bandcampModel.validate({
        type: "bandcamp",
        url: "https://artist.bandcamp.com/album/slug",
        itemId: "42",
        itemType: "playlist",
      }),
    ).toBe(false);
  });

  it("validates Spotify widgets", () => {
    expect(
      spotifyModel.validate({
        type: "spotify",
        url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
      }),
    ).toBe(true);
    expect(spotifyModel.validate({ type: "spotify", url: 42 })).toBe(false);
  });

  it("validates Deezer widgets", () => {
    expect(
      deezerModel.validate({
        type: "deezer",
        url: "https://www.deezer.com/fr/track/3135556",
      }),
    ).toBe(true);
    expect(deezerModel.validate({ type: "deezer", url: 42 })).toBe(false);
  });

  it("validates Apple Music widgets", () => {
    expect(
      appleMusicModel.validate({
        type: "apple_music",
        url: "https://music.apple.com/fr/album/x/617154241",
      }),
    ).toBe(true);
    expect(appleMusicModel.validate({ type: "apple_music", url: 42 })).toBe(
      false,
    );
  });
});

describe("widget model normalization", () => {
  it("returns the same reference when nothing needs trimming", () => {
    const widget = {
      type: "link" as const,
      url: "https://expo.dev",
      label: "Expo",
    };

    expect(linkModel.normalize(widget)).toBe(widget);
    expect(textModel.normalize({ type: "text", text: "Hello" })).toEqual({
      type: "text",
      text: "Hello",
    });
  });

  it("trims text and URLs", () => {
    expect(textModel.normalize({ type: "text", text: "Hello  \n" })).toEqual({
      type: "text",
      text: "Hello",
    });
    expect(
      linkModel.normalize({
        type: "link",
        url: " https://expo.dev ",
        label: " Expo ",
      }),
    ).toEqual({ type: "link", url: "https://expo.dev", label: "Expo" });
    expect(
      youtubeModel.normalize({
        type: "youtube",
        url: " https://youtu.be/a ",
      }),
    ).toEqual({ type: "youtube", url: "https://youtu.be/a" });
    expect(
      spotifyModel.normalize({
        type: "spotify",
        url: " https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M ",
      }),
    ).toEqual({
      type: "spotify",
      url: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
    });
    expect(
      deezerModel.normalize({
        type: "deezer",
        url: " https://www.deezer.com/fr/track/3135556 ",
      }),
    ).toEqual({
      type: "deezer",
      url: "https://www.deezer.com/fr/track/3135556",
    });
    expect(
      appleMusicModel.normalize({
        type: "apple_music",
        url: " https://music.apple.com/fr/album/x/617154241 ",
      }),
    ).toEqual({
      type: "apple_music",
      url: "https://music.apple.com/fr/album/x/617154241",
    });
    expect(
      bandcampModel.normalize({
        type: "bandcamp",
        url: " https://artist.bandcamp.com/album/slug ",
        itemId: "42",
        itemType: "album",
      }),
    ).toEqual({
      type: "bandcamp",
      url: "https://artist.bandcamp.com/album/slug",
      itemId: "42",
      itemType: "album",
    });
  });

  it("leaves video widgets untouched", () => {
    const widget = { type: "video" as const, uri: " file://clip.mp4 " };

    expect(videoModel.normalize(widget)).toBe(widget);
  });

  it("leaves image widgets untouched", () => {
    const widget = {
      type: "image" as const,
      uri: "file://photo.png",
      scale: 1.5,
      offsetX: 0.1,
      offsetY: -0.2,
      aspectRatio: 1.5,
    };

    expect(imageModel.normalize(widget)).toBe(widget);
  });

  it("trims image descriptions and drops blank ones", () => {
    const widget = {
      type: "image" as const,
      uri: "file://photo.png",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      aspectRatio: 1,
      alt: "  A sunset  ",
    };

    expect(imageModel.normalize(widget)).toEqual({
      ...widget,
      alt: "A sunset",
    });
    expect(imageModel.normalize({ ...widget, alt: "   " })).toEqual({
      type: "image",
      uri: "file://photo.png",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      aspectRatio: 1,
    });
    expect(imageModel.equals(widget, { ...widget, alt: "A sunset" })).toBe(
      false,
    );
  });
});
