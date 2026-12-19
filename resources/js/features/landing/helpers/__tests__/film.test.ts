import { describe, expect, it } from "vitest";

import {
  chapterProgress,
  clamp,
  FILM_WIDGET_IDS,
  placedWidgets,
  resolveFilmStep,
  type FilmBlock,
} from "@/features/landing/helpers/film";

function blocks(chapterTops: number[]): FilmBlock[] {
  const steps = ["grid", "arrange", "themes"] as const;

  return [
    { step: "hero", top: 0, bottom: 1000 },
    ...steps.map((step, index) => ({
      step,
      top: chapterTops[index],
      bottom: chapterTops[index] + 1000,
    })),
  ];
}

describe("chapterProgress", () => {
  it("clamps the block against the viewport top", () => {
    expect(chapterProgress(0, 800)).toBe(0);
    expect(chapterProgress(-200, 800)).toBe(0.25);
    expect(chapterProgress(-400, 800)).toBe(0.5);
    expect(chapterProgress(-800, 800)).toBe(1);
    expect(chapterProgress(-1600, 800)).toBe(1);
    expect(chapterProgress(400, 800)).toBe(0);
    expect(chapterProgress(-100, 0)).toBe(0);
  });

  it("clamps helper values to the requested range", () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
    expect(clamp(2, 0, 1)).toBe(1);
  });
});

describe("placedWidgets", () => {
  it("starts empty and fills the five widgets in order", () => {
    expect(placedWidgets(0)).toEqual([]);
    expect(placedWidgets(-0.5)).toEqual([]);
    expect(placedWidgets(1)).toEqual(FILM_WIDGET_IDS);
    expect(placedWidgets(1)).toEqual([
      "text",
      "links",
      "image",
      "gallery",
      "spotify",
    ]);
    expect(placedWidgets(2)).toEqual(FILM_WIDGET_IDS);
  });

  it("places one widget per threshold", () => {
    expect(placedWidgets(0.14)).toEqual([]);
    expect(placedWidgets(0.15)).toEqual(["text"]);
    expect(placedWidgets(0.29)).toEqual(["text"]);
    expect(placedWidgets(0.3)).toEqual(["text", "links"]);
    expect(placedWidgets(0.45)).toEqual(["text", "links", "image"]);
    expect(placedWidgets(0.6)).toEqual(["text", "links", "image", "gallery"]);
    expect(placedWidgets(0.75)).toEqual([
      "text",
      "links",
      "image",
      "gallery",
      "spotify",
    ]);
  });

  it("is monotonic and yields the reverse when scrolling back", () => {
    const forward = [0, 0.2, 0.4, 0.62, 0.8, 1].map((progress) =>
      placedWidgets(progress),
    );

    for (let index = 1; index < forward.length; index += 1) {
      expect(forward[index].slice(0, forward[index - 1].length)).toEqual(
        forward[index - 1],
      );
      expect(forward[index].length).toBeGreaterThanOrEqual(
        forward[index - 1].length,
      );
    }

    const backward = [1, 0.8, 0.62, 0.4, 0.2, 0].map((progress) =>
      placedWidgets(progress),
    );

    expect(backward).toEqual([...forward].reverse());
    expect(placedWidgets(0.8)).toEqual([
      "text",
      "links",
      "image",
      "gallery",
      "spotify",
    ]);
    expect(placedWidgets(0.62)).toEqual(["text", "links", "image", "gallery"]);
    expect(placedWidgets(0.2)).toEqual(["text"]);
  });
});

describe("resolveFilmStep", () => {
  it("stays on the hero while the hero copy is centered", () => {
    expect(resolveFilmStep(blocks([1000, 2000, 3000]), 800)).toBe("hero");
  });

  it("selects the chapter whose copy block sits in the viewport center", () => {
    expect(resolveFilmStep(blocks([-200, 800, 1800]), 800)).toBe("grid");
    expect(resolveFilmStep(blocks([-1200, -100, 900]), 800)).toBe("arrange");
    expect(resolveFilmStep(blocks([-2200, -1200, -200]), 800)).toBe("themes");
  });

  it("keeps the last chapter active once the story is scrolled past", () => {
    expect(resolveFilmStep(blocks([-4000, -3000, -2000]), 800)).toBe("themes");
  });

  it("is reversible and returns to earlier chapters when scrolling up", () => {
    const descending = blocks([-1200, -100, 900]);

    expect(resolveFilmStep(descending, 800)).toBe("arrange");
    expect(resolveFilmStep(blocks([-1200, 900, 1900]), 800)).toBe("grid");
  });
});
