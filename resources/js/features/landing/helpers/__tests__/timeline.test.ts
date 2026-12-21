import { describe, expect, it } from "vitest";

import {
  COPY_THRESHOLDS,
  PAGE_WIDGET_IDS,
  SHARE_BEATS,
  clamp,
  placedWidgets,
  resolveActiveScene,
  revealStep,
  sceneProgress,
  type SceneBlock,
} from "@/features/landing/helpers/timeline";

function blocks(sceneTops: number[]): SceneBlock[] {
  const scenes = ["place", "compose", "themes", "share"] as const;

  return scenes.map((scene, index) => ({
    scene,
    top: sceneTops[index],
    bottom: sceneTops[index] + 1000,
  }));
}

describe("sceneProgress", () => {
  it("maps a pinned wrapper travel to a clamped 0..1 progress", () => {
    expect(sceneProgress(0, 2000, 1000)).toBe(0);
    expect(sceneProgress(-250, 2000, 1000)).toBe(0.25);
    expect(sceneProgress(-500, 2000, 1000)).toBe(0.5);
    expect(sceneProgress(-1000, 2000, 1000)).toBe(1);
    expect(sceneProgress(-1500, 2000, 1000)).toBe(1);
    expect(sceneProgress(400, 2000, 1000)).toBe(0);
  });

  it("handles wrappers that are no taller than the viewport", () => {
    expect(sceneProgress(10, 800, 1000)).toBe(0);
    expect(sceneProgress(0, 800, 1000)).toBe(1);
    expect(sceneProgress(-40, 800, 1000)).toBe(1);
  });

  it("clamps helper values to the requested range", () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
    expect(clamp(2, 0, 1)).toBe(1);
  });
});

describe("placedWidgets", () => {
  it("starts empty and fills the nine widgets in order", () => {
    expect(placedWidgets(0)).toEqual([]);
    expect(placedWidgets(-0.5)).toEqual([]);
    expect(placedWidgets(1)).toEqual(PAGE_WIDGET_IDS);
    expect(placedWidgets(2)).toEqual(PAGE_WIDGET_IDS);
  });

  it("places one widget per threshold", () => {
    expect(placedWidgets(0.07)).toEqual([]);
    expect(placedWidgets(0.08)).toEqual(["text"]);
    expect(placedWidgets(0.16)).toEqual(["text", "gallery"]);
    expect(placedWidgets(0.24)).toEqual(["text", "gallery", "links"]);
    expect(placedWidgets(0.32)).toEqual(["text", "gallery", "links", "event"]);
    expect(placedWidgets(0.4)).toEqual([
      "text",
      "gallery",
      "links",
      "event",
      "spotify",
    ]);
    expect(placedWidgets(0.48)).toEqual([
      "text",
      "gallery",
      "links",
      "event",
      "spotify",
      "social-instagram",
    ]);
    expect(placedWidgets(0.54)).toEqual([
      "text",
      "gallery",
      "links",
      "event",
      "spotify",
      "social-instagram",
      "social-tiktok",
    ]);
    expect(placedWidgets(0.6)).toEqual([
      "text",
      "gallery",
      "links",
      "event",
      "spotify",
      "social-instagram",
      "social-tiktok",
      "social-facebook",
    ]);
    expect(placedWidgets(0.66)).toEqual([
      "text",
      "gallery",
      "links",
      "event",
      "spotify",
      "social-instagram",
      "social-tiktok",
      "social-facebook",
      "social-linkedin",
    ]);
  });

  it("is monotonic and yields the reverse when scrolling back", () => {
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1];
    const forward = steps.map((progress) => placedWidgets(progress));
    const backward = [...steps]
      .reverse()
      .map((progress) => placedWidgets(progress));

    expect(backward).toEqual([...forward].reverse());

    for (let index = 1; index < forward.length; index += 1) {
      expect(forward[index].slice(0, forward[index - 1].length)).toEqual(
        forward[index - 1],
      );
    }
  });
});

describe("revealStep", () => {
  it("counts reached thresholds from 0 to 3", () => {
    expect(revealStep(0, COPY_THRESHOLDS.place)).toBe(0);
    expect(revealStep(0.05, COPY_THRESHOLDS.place)).toBe(1);
    expect(revealStep(0.28, COPY_THRESHOLDS.place)).toBe(2);
    expect(revealStep(0.52, COPY_THRESHOLDS.place)).toBe(3);
    expect(revealStep(1, COPY_THRESHOLDS.place)).toBe(3);
  });

  it("reveals share highlights after the host line", () => {
    expect(revealStep(0.1, SHARE_BEATS)).toBe(1);
    expect(revealStep(0.34, SHARE_BEATS)).toBe(2);
    expect(revealStep(0.58, SHARE_BEATS)).toBe(3);
  });
});

describe("resolveActiveScene", () => {
  it("stays on the hero while every scene sits below mid-viewport", () => {
    expect(resolveActiveScene(blocks([900, 1900, 2900, 3900]), 800)).toBe(
      "hero",
    );
  });

  it("selects the last scene whose top passed mid-viewport", () => {
    expect(resolveActiveScene(blocks([-200, 800, 1800, 2800]), 800)).toBe(
      "place",
    );
    expect(resolveActiveScene(blocks([-1200, -100, 900, 1900]), 800)).toBe(
      "compose",
    );
    expect(resolveActiveScene(blocks([-2200, -1200, -200, 900]), 800)).toBe(
      "themes",
    );
  });

  it("keeps the last scene active once the story is scrolled past", () => {
    expect(resolveActiveScene(blocks([-4000, -3000, -2000, -1000]), 800)).toBe(
      "share",
    );
  });

  it("is reversible when scrolling back up", () => {
    expect(resolveActiveScene(blocks([-1200, -100, 900, 1900]), 800)).toBe(
      "compose",
    );
    expect(resolveActiveScene(blocks([-1200, 900, 1900, 2900]), 800)).toBe(
      "place",
    );
  });
});
