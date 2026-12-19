import { describe, expect, it } from "vitest";

import {
  addWidget,
  canPlaceWidget,
  createInitialState,
  cycleWidgetSize,
  getPlaygroundRowCount,
  getPlaygroundSizes,
  isPlaygroundFull,
  moveWidget,
  nextWidgetSize,
  PLAYGROUND_MAX_WIDGETS,
  removeWidget,
  resetState,
  resizeWidget,
} from "@/features/landing/helpers/playground";

function addMany(times: number) {
  let state = createInitialState();

  for (let index = 0; index < times; index += 1) {
    state = addWidget(state, "text");
  }

  return state;
}

describe("playground initial state", () => {
  it("places Text, Image and Link on the 4-column grid", () => {
    const state = createInitialState();

    expect(state.nextId).toBe(4);
    expect(state.widgets).toEqual([
      { id: "widget-1", size: "2x2", type: "text", x: 0, y: 0 },
      { id: "widget-2", size: "2x2", type: "image", x: 2, y: 0 },
      { id: "widget-3", size: "2x2", type: "link", x: 2, y: 2 },
    ]);
    expect(getPlaygroundRowCount(state.widgets)).toBe(4);
  });

  it("returns a fresh state on reset", () => {
    const changed = addWidget(createInitialState(), "gallery");
    const reset = resetState();

    expect(reset).toEqual(createInitialState());
    expect(reset).not.toBe(changed);
    expect(reset.widgets).toHaveLength(3);
  });
});

describe("playground add", () => {
  it("places a new widget in the first free slot scanning top-left", () => {
    const state = addWidget(createInitialState(), "text");
    const added = state.widgets.at(-1);

    expect(added).toEqual({
      id: "widget-4",
      size: "2x2",
      type: "text",
      x: 0,
      y: 2,
    });
    expect(state.nextId).toBe(5);
  });

  it("uses the per-type default size and auto-extends rows", () => {
    const spotify = addWidget(createInitialState(), "spotify");
    const added = spotify.widgets.at(-1);

    expect(added).toMatchObject({ size: "4x2", type: "spotify", x: 0, y: 4 });
    expect(getPlaygroundRowCount(spotify.widgets)).toBe(6);
  });

  it("caps the demo at 8 widgets and returns the same state when full", () => {
    const state = addMany(5);

    expect(state.widgets).toHaveLength(PLAYGROUND_MAX_WIDGETS);
    expect(isPlaygroundFull(state)).toBe(true);

    const overflow = addWidget(state, "link");

    expect(overflow).toBe(state);
    expect(overflow.widgets).toHaveLength(PLAYGROUND_MAX_WIDGETS);
  });

  it("refills a slot freed by remove before extending rows", () => {
    const initial = createInitialState();
    const withoutImage = removeWidget(initial, "widget-2");
    const state = addWidget(withoutImage, "text");
    const added = state.widgets.at(-1);

    expect(added).toMatchObject({ x: 2, y: 0, size: "2x2" });
    expect(state.nextId).toBe(initial.nextId + 1);
  });
});

describe("playground move", () => {
  it("moves a widget to a free cell", () => {
    const state = moveWidget(createInitialState(), "widget-1", { x: 0, y: 2 });
    const moved = state.widgets.find((widget) => widget.id === "widget-1");

    expect(moved).toMatchObject({ x: 0, y: 2 });
  });

  it("rejects a move that overlaps another widget", () => {
    const initial = createInitialState();
    const collision = moveWidget(initial, "widget-1", { x: 2, y: 0 });

    expect(collision).toBe(initial);
    expect(moveWidget(initial, "widget-2", { x: 0, y: 0 })).toBe(initial);
  });

  it("rejects a move that leaves the grid or targets the same cell", () => {
    const initial = createInitialState();

    expect(moveWidget(initial, "widget-3", { x: 3, y: 2 })).toBe(initial);
    expect(moveWidget(initial, "widget-1", { x: -1, y: 0 })).toBe(initial);
    expect(moveWidget(initial, "widget-1", { x: 0, y: -1 })).toBe(initial);
    expect(moveWidget(initial, "widget-1", { x: 0, y: 0 })).toBe(initial);
    expect(moveWidget(initial, "missing", { x: 0, y: 2 })).toBe(initial);
  });

  it("allows moving down into newly extended rows", () => {
    const state = moveWidget(createInitialState(), "widget-1", { x: 0, y: 4 });

    expect(state.widgets.find((widget) => widget.id === "widget-1")?.y).toBe(4);
    expect(getPlaygroundRowCount(state.widgets)).toBe(6);
  });
});

describe("playground resize", () => {
  it("accepts an allowed size that fits without overlap", () => {
    const state = resizeWidget(createInitialState(), "widget-1", "2x4");
    const resized = state.widgets.find((widget) => widget.id === "widget-1");

    expect(resized).toMatchObject({ size: "2x4", x: 0, y: 0 });
  });

  it("rejects a resize that collides or leaves the grid", () => {
    const initial = createInitialState();

    // Image would grow into the Link below it.
    expect(resizeWidget(initial, "widget-2", "2x4")).toBe(initial);
    // Link at x=2 cannot span 4 columns.
    expect(resizeWidget(initial, "widget-3", "4x2")).toBe(initial);
  });

  it("rejects sizes outside the widget type model and no-op resizes", () => {
    const initial = createInitialState();

    expect(resizeWidget(initial, "widget-3", "4x4")).toBe(initial);
    expect(resizeWidget(initial, "widget-1", "2x2")).toBe(initial);
    expect(resizeWidget(initial, "missing", "2x4")).toBe(initial);
    expect(getPlaygroundSizes("link")).not.toContain("4x4");
  });

  it("cycles through each widget type's allowed sizes and wraps", () => {
    expect(nextWidgetSize("text", "2x2")).toBe("2x4");
    expect(nextWidgetSize("text", "2x4")).toBe("4x2");
    expect(nextWidgetSize("text", "4x2")).toBe("4x4");
    expect(nextWidgetSize("text", "4x4")).toBe("2x2");
    expect(nextWidgetSize("link", "2x2")).toBe("2x4");
    expect(nextWidgetSize("link", "4x2")).toBe("2x2");
    expect(nextWidgetSize("link", "1x1")).toBe("2x2");
    expect(nextWidgetSize("spotify", "4x2")).toBe("4x4");
    expect(nextWidgetSize("gallery", "4x4")).toBe("2x2");
  });

  it("cycles a widget when the next size fits and keeps it otherwise", () => {
    const initial = createInitialState();
    const cycled = cycleWidgetSize(initial, "widget-1");

    expect(
      cycled.widgets.find((widget) => widget.id === "widget-1")?.size,
    ).toBe("2x4");
    expect(cycleWidgetSize(initial, "widget-2")).toBe(initial);
    expect(cycleWidgetSize(initial, "missing")).toBe(initial);
  });

  it("checks placement against the grid bounds and other widgets", () => {
    const initial = createInitialState();

    expect(canPlaceWidget(initial, "widget-1", { x: 2, y: 0 }, "2x2")).toBe(
      false,
    );
    expect(canPlaceWidget(initial, "widget-1", { x: 0, y: 2 }, "2x2")).toBe(
      true,
    );
    expect(canPlaceWidget(initial, null, { x: 3, y: 4 }, "2x2")).toBe(false);
    expect(canPlaceWidget(initial, null, { x: 0.5, y: 0 }, "2x2")).toBe(false);
  });
});

describe("playground remove", () => {
  it("removes a widget and ignores unknown ids", () => {
    const initial = createInitialState();
    const state = removeWidget(initial, "widget-2");

    expect(state.widgets.map((widget) => widget.id)).toEqual([
      "widget-1",
      "widget-3",
    ]);
    expect(removeWidget(initial, "missing")).toBe(initial);
  });
});
