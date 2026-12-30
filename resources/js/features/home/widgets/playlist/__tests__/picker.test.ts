import { beforeEach, describe, expect, it, vi } from "vitest";

const pickFile = vi.fn();
const pickFiles = vi.fn();
const saveMedia = vi.fn();

vi.mock("@/lib/dom/pickFile", () => ({
  pickFile: (...args: unknown[]) => pickFile(...args),
  pickFiles: (...args: unknown[]) => pickFiles(...args),
}));

vi.mock("@/lib/storage/mediaStore", () => ({
  saveMedia: (...args: unknown[]) => saveMedia(...args),
}));

import {
  pickPlaylistCoverAsync,
  pickTracksAsync,
} from "@/features/home/widgets/playlist/picker";

function file(name: string): File {
  return { name } as File;
}

describe("pickTracksAsync", () => {
  beforeEach(() => {
    pickFile.mockReset();
    pickFiles.mockReset();
    saveMedia.mockReset();
  });

  it("returns no tracks when the picker is cancelled", async () => {
    pickFiles.mockResolvedValue([]);

    await expect(pickTracksAsync()).resolves.toEqual([]);
    expect(saveMedia).not.toHaveBeenCalled();
  });

  it("uploads audio files and pre-fills titles from file names", async () => {
    pickFiles.mockResolvedValue([file("Night Drive.mp3"), file("boucle.m4a")]);
    saveMedia
      .mockResolvedValueOnce("media:pages/1/night.mp3")
      .mockResolvedValueOnce("media:pages/1/boucle.m4a");

    await expect(pickTracksAsync()).resolves.toEqual([
      { uri: "media:pages/1/night.mp3", title: "Night Drive" },
      { uri: "media:pages/1/boucle.m4a", title: "boucle" },
    ]);
    expect(pickFiles).toHaveBeenCalledWith(
      ".mp3,.m4a,.ogg,audio/mpeg,audio/mp4,audio/ogg",
    );
  });

  it("skips files that fail to upload", async () => {
    pickFiles.mockResolvedValue([file("bad.mp3"), file("good.ogg")]);
    saveMedia
      .mockResolvedValueOnce("")
      .mockResolvedValueOnce("media:pages/1/good.ogg");

    await expect(pickTracksAsync()).resolves.toEqual([
      { uri: "media:pages/1/good.ogg", title: "good" },
    ]);
  });
});

describe("pickPlaylistCoverAsync", () => {
  beforeEach(() => {
    pickFile.mockReset();
    saveMedia.mockReset();
  });

  it("returns null when the picker is cancelled or the upload fails", async () => {
    pickFile.mockResolvedValueOnce(null);
    await expect(pickPlaylistCoverAsync()).resolves.toBeNull();
    expect(saveMedia).not.toHaveBeenCalled();

    pickFile.mockResolvedValueOnce(file("cover.jpg"));
    saveMedia.mockResolvedValueOnce("");
    await expect(pickPlaylistCoverAsync()).resolves.toBeNull();
  });

  it("uploads the picked cover image", async () => {
    pickFile.mockResolvedValue(file("cover.jpg"));
    saveMedia.mockResolvedValue("media:pages/1/cover.jpg");

    await expect(pickPlaylistCoverAsync()).resolves.toEqual({
      uri: "media:pages/1/cover.jpg",
    });
    expect(pickFile).toHaveBeenCalledWith("image/*");
  });
});
