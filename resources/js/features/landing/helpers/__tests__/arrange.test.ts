import { describe, expect, it } from "vitest";

import {
  ARRANGE_FINAL_ORDER,
  ARRANGE_INITIAL_ORDER,
  arrangeState,
  slotsForOrder,
} from "@/features/landing/helpers/arrange";
import type { PageWidgetId } from "@/features/landing/helpers/timeline";

const SOCIAL: PageWidgetId[] = [
  "social-instagram",
  "social-tiktok",
  "social-facebook",
  "social-linkedin",
];

const INITIAL: PageWidgetId[] = [
  "gallery",
  "text",
  "links",
  "event",
  "spotify",
  ...SOCIAL,
];
const AFTER_MOVE_1: PageWidgetId[] = [
  "links",
  "text",
  "gallery",
  "event",
  "spotify",
  ...SOCIAL,
];
const FINAL: PageWidgetId[] = [
  "links",
  "text",
  "gallery",
  "spotify",
  "event",
  ...SOCIAL,
];

describe("arrangeState", () => {
  it("returns the initial order and hides the cursor at progress 0", () => {
    const state = arrangeState(0);

    expect(state.phase).toBe("idle");
    expect(state.move).toBeNull();
    expect(state.order).toEqual(INITIAL);
    expect(state.dragged).toBeNull();
    expect(state.targetSlot).toBeNull();
    expect(state.cursor.visible).toBe(false);
    expect(ARRANGE_INITIAL_ORDER).toEqual(INITIAL);
  });

  it("walks move 1 through approach, lift, drag and drop", () => {
    const approach = arrangeState(0.15);

    expect(approach.phase).toBe("approach");
    expect(approach.move).toBe(1);
    expect(approach.order).toEqual(INITIAL);
    expect(approach.cursor.visible).toBe(true);
    expect(approach.cursor.state).toBe("pointer");
    expect(approach.targetSlot).toBeNull();

    const lift = arrangeState(0.2);

    expect(lift.phase).toBe("lift");
    expect(lift.move).toBe(1);
    expect(lift.order).toEqual(INITIAL);
    expect(lift.dragged).toBe("links");
    expect(lift.cursor.state).toBe("grabbing");
    expect(lift.cursor.labelWidget).toBe("links");

    const drag = arrangeState(0.3);

    expect(drag.phase).toBe("drag");
    expect(drag.move).toBe(1);
    expect(drag.order).toEqual(AFTER_MOVE_1);
    expect(drag.dragged).toBe("links");
    expect(drag.targetSlot).toBe(0);
    expect(drag.slots).toEqual(slotsForOrder(INITIAL));
    expect(drag.cursor.state).toBe("grabbing");

    const drop = arrangeState(0.45);

    expect(drop.phase).toBe("drop");
    expect(drop.move).toBe(1);
    expect(drop.order).toEqual(AFTER_MOVE_1);
    expect(drop.dragged).toBeNull();
    expect(drop.targetSlot).toBeNull();
    expect(drop.slots).toEqual(slotsForOrder(AFTER_MOVE_1));
    expect(drop.cursor.state).toBe("pointer");
    expect(drop.cursor.labelWidget).toBeNull();
  });

  it("rests between the two moves with the first move applied", () => {
    const rest = arrangeState(0.52);

    expect(rest.phase).toBe("rest");
    expect(rest.move).toBeNull();
    expect(rest.order).toEqual(AFTER_MOVE_1);
    expect(rest.dragged).toBeNull();
    expect(rest.cursor.visible).toBe(true);
    expect(rest.cursor.state).toBe("pointer");
    expect(rest.cursor.labelWidget).toBeNull();
  });

  it("drags spotify into slot 3 during move 2", () => {
    const approach = arrangeState(0.58);

    expect(approach.phase).toBe("approach");
    expect(approach.move).toBe(2);
    expect(approach.order).toEqual(AFTER_MOVE_1);

    const drag = arrangeState(0.7);

    expect(drag.phase).toBe("drag");
    expect(drag.move).toBe(2);
    expect(drag.order).toEqual(FINAL);
    expect(drag.dragged).toBe("spotify");
    expect(drag.targetSlot).toBe(3);
    expect(drag.slots).toEqual(slotsForOrder(AFTER_MOVE_1));
    expect(drag.cursor.state).toBe("grabbing");
    expect(drag.cursor.labelWidget).toBe("spotify");

    const drop = arrangeState(0.8);

    expect(drop.phase).toBe("drop");
    expect(drop.move).toBe(2);
    expect(drop.order).toEqual(FINAL);
    expect(drop.slots).toEqual(slotsForOrder(FINAL));
  });

  it("settles on the final order from 0.85 with the cursor hidden", () => {
    for (const progress of [0.85, 1, 1.4]) {
      const state = arrangeState(progress);

      expect(state.phase).toBe("settled");
      expect(state.move).toBeNull();
      expect(state.order).toEqual(FINAL);
      expect(state.slots).toEqual(slotsForOrder(FINAL));
      expect(state.dragged).toBeNull();
      expect(state.targetSlot).toBeNull();
      expect(state.cursor.visible).toBe(false);
    }

    expect(ARRANGE_FINAL_ORDER).toEqual(FINAL);
    expect(arrangeState(-1).phase).toBe("idle");
  });

  it("moves the cursor toward the grabbed widget and then the target slot", () => {
    const approachStart = arrangeState(0.1);
    const approachMid = arrangeState(0.15);
    const lift = arrangeState(0.2);
    const drag = arrangeState(0.3);
    const drop = arrangeState(0.45);

    expect(approachMid.cursor.x).toBeLessThan(approachStart.cursor.x);
    expect(approachMid.cursor.y).toBeLessThan(approachStart.cursor.y);
    expect(lift.cursor.x).toBeCloseTo(0.25);
    expect(lift.cursor.y).toBeCloseTo(0.5);
    expect(drag.cursor.x).toBeGreaterThan(lift.cursor.x);
    expect(drop.cursor.x).toBeCloseTo(0.75);
    expect(drop.cursor.y).toBeCloseTo(1 / 6);
  });

  it("mirrors the exact sequence when scrolling back", () => {
    const steps = [0, 0.12, 0.2, 0.3, 0.45, 0.52, 0.6, 0.66, 0.7, 0.8, 0.9, 1];
    const forward = steps.map((step) => arrangeState(step));
    const backward = [...steps].reverse().map((step) => arrangeState(step));

    expect(forward.map((state) => state.order)).toEqual([
      INITIAL,
      INITIAL,
      INITIAL,
      AFTER_MOVE_1,
      AFTER_MOVE_1,
      AFTER_MOVE_1,
      AFTER_MOVE_1,
      AFTER_MOVE_1,
      FINAL,
      FINAL,
      FINAL,
      FINAL,
    ]);
    expect(backward).toEqual([...forward].reverse());
  });
});
