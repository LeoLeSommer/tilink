import { clamp, type PageWidgetId } from "./timeline";

const SOCIAL_ORDER: readonly PageWidgetId[] = [
  "social-instagram",
  "social-tiktok",
  "social-facebook",
  "social-linkedin",
];

export const ARRANGE_INITIAL_ORDER: readonly PageWidgetId[] = [
  "gallery",
  "text",
  "links",
  "event",
  "spotify",
  ...SOCIAL_ORDER,
];

export const ARRANGE_FINAL_ORDER: readonly PageWidgetId[] = [
  "links",
  "text",
  "gallery",
  "spotify",
  "event",
  ...SOCIAL_ORDER,
];

export type ArrangePhase =
  | "idle"
  | "approach"
  | "lift"
  | "drag"
  | "drop"
  | "rest"
  | "settled";

export type ArrangeCursorState = "pointer" | "grabbing";

export type ArrangeCursor = {
  visible: boolean;
  state: ArrangeCursorState;
  labelWidget: PageWidgetId | null;
  x: number;
  y: number;
};

export type ArrangeState = {
  phase: ArrangePhase;
  move: 1 | 2 | null;
  order: readonly PageWidgetId[];
  slots: Record<PageWidgetId, number>;
  dragged: PageWidgetId | null;
  targetSlot: number | null;
  cursor: ArrangeCursor;
};

export type ArrangeMove = {
  id: 1 | 2;
  start: number;
  end: number;
  widget: PageWidgetId;
  targetSlot: number;
  order: readonly PageWidgetId[];
};

export const ARRANGE_MOVES: readonly ArrangeMove[] = [
  {
    id: 1,
    start: 0.1,
    end: 0.5,
    widget: "links",
    targetSlot: 0,
    order: ["links", "text", "gallery", "event", "spotify", ...SOCIAL_ORDER],
  },
  {
    id: 2,
    start: 0.55,
    end: 0.85,
    widget: "spotify",
    targetSlot: 3,
    order: ["links", "text", "gallery", "spotify", "event", ...SOCIAL_ORDER],
  },
];

const APPROACH_END = 0.25;
const LIFT_END = 0.4;
const DRAG_END = 0.75;

type Point = { x: number; y: number };

/** Center of each grid slot as a fraction of the grid content box. */
export const ARRANGE_SLOT_CENTERS: readonly Point[] = [
  { x: 0.75, y: 1 / 6 },
  { x: 0.875, y: 0.5 },
  { x: 0.25, y: 0.5 },
  { x: 0.25, y: 5 / 6 },
  { x: 0.75, y: 5 / 6 },
  { x: 0.5625, y: 5 / 12 },
  { x: 0.6875, y: 5 / 12 },
  { x: 0.5625, y: 7 / 12 },
  { x: 0.6875, y: 7 / 12 },
];

const CURSOR_START: Point = { x: 0.95, y: 0.95 };

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);

  return c * c * (3 - 2 * c);
}

function lerpPoint(from: Point, to: Point, t: number): Point {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
  };
}

function slotCenter(slot: number): Point {
  return ARRANGE_SLOT_CENTERS[slot] ?? ARRANGE_SLOT_CENTERS[0];
}

/** Maps each widget to the slot index it occupies in the given order. */
export function slotsForOrder(
  order: readonly PageWidgetId[],
): Record<PageWidgetId, number> {
  const slots: Partial<Record<PageWidgetId, number>> = {};

  order.forEach((widget, slot) => {
    slots[widget] = slot;
  });

  return slots as Record<PageWidgetId, number>;
}

export const ARRANGE_INITIAL_SLOTS = slotsForOrder(ARRANGE_INITIAL_ORDER);
export const ARRANGE_FINAL_SLOTS = slotsForOrder(ARRANGE_FINAL_ORDER);

function cursor(
  visible: boolean,
  state: ArrangeCursorState,
  labelWidget: PageWidgetId | null,
  point: Point,
): ArrangeCursor {
  return { visible, state, labelWidget, x: point.x, y: point.y };
}

/**
 * Arrange chapter state for a chapter progress (0 to 1). Pure: scrolling back
 * yields the exact mirrored sequence, with no timer or one-shot animation.
 */
export function arrangeState(progress: number): ArrangeState {
  const p = clamp(progress, 0, 1);

  let previousOrder: readonly PageWidgetId[] = ARRANGE_INITIAL_ORDER;
  let previousPoint: Point = CURSOR_START;

  for (const move of ARRANGE_MOVES) {
    const fromPoint = slotCenter(previousOrder.indexOf(move.widget));
    const toPoint = slotCenter(move.targetSlot);

    if (p >= move.end) {
      previousOrder = move.order;
      previousPoint = toPoint;
      continue;
    }

    if (p < move.start) {
      break;
    }

    const u = (p - move.start) / (move.end - move.start);
    const previousSlots = slotsForOrder(previousOrder);

    if (u < APPROACH_END) {
      const point = lerpPoint(
        previousPoint,
        fromPoint,
        smoothstep(u / APPROACH_END),
      );

      return {
        phase: "approach",
        move: move.id,
        order: previousOrder,
        slots: previousSlots,
        dragged: null,
        targetSlot: null,
        cursor: cursor(true, "pointer", null, point),
      };
    }

    if (u < LIFT_END) {
      return {
        phase: "lift",
        move: move.id,
        order: previousOrder,
        slots: previousSlots,
        dragged: move.widget,
        targetSlot: null,
        cursor: cursor(true, "grabbing", move.widget, fromPoint),
      };
    }

    if (u < DRAG_END) {
      const t = smoothstep((u - LIFT_END) / (DRAG_END - LIFT_END));
      const point = lerpPoint(fromPoint, toPoint, t);

      return {
        phase: "drag",
        move: move.id,
        order: move.order,
        slots: previousSlots,
        dragged: move.widget,
        targetSlot: move.targetSlot,
        cursor: cursor(true, "grabbing", move.widget, point),
      };
    }

    return {
      phase: "drop",
      move: move.id,
      order: move.order,
      slots: slotsForOrder(move.order),
      dragged: null,
      targetSlot: null,
      cursor: cursor(true, "pointer", null, toPoint),
    };
  }

  if (p < ARRANGE_MOVES[0].start) {
    return {
      phase: "idle",
      move: null,
      order: ARRANGE_INITIAL_ORDER,
      slots: slotsForOrder(ARRANGE_INITIAL_ORDER),
      dragged: null,
      targetSlot: null,
      cursor: cursor(false, "pointer", null, CURSOR_START),
    };
  }

  if (p >= ARRANGE_MOVES[ARRANGE_MOVES.length - 1].end) {
    return {
      phase: "settled",
      move: null,
      order: ARRANGE_FINAL_ORDER,
      slots: slotsForOrder(ARRANGE_FINAL_ORDER),
      dragged: null,
      targetSlot: null,
      cursor: cursor(false, "pointer", null, previousPoint),
    };
  }

  return {
    phase: "rest",
    move: null,
    order: previousOrder,
    slots: slotsForOrder(previousOrder),
    dragged: null,
    targetSlot: null,
    cursor: cursor(true, "pointer", null, previousPoint),
  };
}
