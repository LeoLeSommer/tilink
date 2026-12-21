import { describe, expect, it } from "vitest";

import {
  blendProgress,
  copyLeaving,
  heroHandoffProgress,
  lerpBox,
  resolveTravelerPlacement,
  smoothstep01,
  type TravelerBox,
  type TravelerSceneInput,
} from "@/features/landing/helpers/traveler";

function box(
  left: number,
  top: number,
  width: number,
  height: number,
): TravelerBox {
  return { left, top, width, height };
}

function scene(
  sceneName: TravelerSceneInput["scene"],
  overrides: Partial<TravelerSceneInput> = {},
): TravelerSceneInput {
  return {
    scene: sceneName,
    active: false,
    progress: 0,
    liveBox: box(0, 0, 300, 225),
    pinnedBox: box(0, 0, 300, 225),
    ...overrides,
  };
}

describe("traveler geometry helpers", () => {
  it("smoothsteps and lerps boxes", () => {
    expect(smoothstep01(-1)).toBe(0);
    expect(smoothstep01(0.5)).toBe(0.5);
    expect(smoothstep01(2)).toBe(1);
    expect(lerpBox(box(0, 0, 100, 100), box(200, 40, 50, 50), 0.5)).toEqual(
      box(100, 20, 75, 75),
    );
  });

  it("blends over the travel window", () => {
    expect(blendProgress(0.5, [0.8, 1])).toBe(0);
    expect(blendProgress(0.9, [0.8, 1])).toBeCloseTo(0.5);
    expect(blendProgress(1, [0.8, 1])).toBe(1);
  });

  it("maps the hero handoff across the place entry", () => {
    expect(heroHandoffProgress(1000, 1000)).toBe(0);
    expect(heroHandoffProgress(500, 1000)).toBeCloseTo(0.5);
    expect(heroHandoffProgress(0, 1000)).toBe(1);
  });
});

describe("resolveTravelerPlacement", () => {
  const scenes = [
    scene("place", {
      liveBox: box(400, 100, 300, 225),
      pinnedBox: box(400, 100, 300, 225),
    }),
    scene("compose", {
      liveBox: box(800, 100, 300, 225),
      pinnedBox: box(80, 120, 300, 225),
    }),
  ];

  it("keeps the hero and blends toward place before the film", () => {
    const placement = resolveTravelerPlacement(
      box(700, 50, 300, 225),
      0.5,
      scenes,
    );

    expect(placement?.look).toBe("hero");
    expect(placement?.box.left).toBeCloseTo(550);
    expect(placement?.box.top).toBeCloseTo(75);
  });

  it("holds on the place anchor before its travel window", () => {
    const placement = resolveTravelerPlacement(box(700, 50, 300, 225), 1, [
      { ...scenes[0], active: true, progress: 0.4 },
      { ...scenes[1], active: false, progress: 0 },
    ]);

    expect(placement?.look).toBe("place");
    expect(placement?.box).toEqual(scenes[0].liveBox);
  });

  it("travels to the next pinned anchor while keeping the current look", () => {
    const placement = resolveTravelerPlacement(box(700, 50, 300, 225), 1, [
      { ...scenes[0], active: true, progress: 0.9 },
      { ...scenes[1], active: false, progress: 0 },
    ]);

    expect(placement?.look).toBe("place");
    expect(placement?.box.left).toBeGreaterThan(80);
    expect(placement?.box.left).toBeLessThan(400);
  });

  it("switches the look only when the next scene becomes current", () => {
    const placement = resolveTravelerPlacement(box(700, 50, 300, 225), 1, [
      { ...scenes[0], active: true, progress: 1 },
      { ...scenes[1], active: true, progress: 0 },
    ]);

    expect(placement?.look).toBe("compose");
    expect(placement?.box).toEqual(scenes[1].liveBox);
  });

  it("stays on the next pinned anchor after the outgoing scene unpins", () => {
    const placement = resolveTravelerPlacement(box(700, 50, 300, 225), 1, [
      {
        ...scenes[0],
        active: true,
        progress: 1,
        liveBox: box(400, -300, 300, 225),
      },
      { ...scenes[1], active: false, progress: 0 },
    ]);

    expect(placement?.look).toBe("place");
    expect(placement?.box).toEqual(scenes[1].pinnedBox);
  });

  it("tracks the live last-scene anchor to stay in place and scroll out", () => {
    const placement = resolveTravelerPlacement(box(700, 50, 300, 225), 1, [
      {
        ...scene("themes", {
          active: true,
          progress: 1,
          liveBox: box(100, -500, 200, 150),
        }),
      },
    ]);

    expect(placement).toEqual({
      box: box(100, -500, 200, 150),
      look: "themes",
    });
  });
});

describe("copyLeaving", () => {
  it("marks outgoing scene copy before the travel window", () => {
    expect(copyLeaving("place", 0.5)).toBe(false);
    expect(copyLeaving("place", 0.7)).toBe(true);
    expect(copyLeaving("compose", 0.75)).toBe(true);
    expect(copyLeaving("themes", 0.9)).toBe(false);
    expect(copyLeaving("share", 0.9)).toBe(false);
  });
});
