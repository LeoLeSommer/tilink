import { describe, expect, it } from "vitest";

import {
  chapterProgress,
  clamp,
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
