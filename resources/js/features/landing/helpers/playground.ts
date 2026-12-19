import { getSpan, type CardSize } from "@/features/home/helpers/gridLayout";

export const PLAYGROUND_COLUMNS = 4;
export const PLAYGROUND_MAX_WIDGETS = 8;

export const PLAYGROUND_WIDGET_TYPES = [
  "text",
  "link",
  "image",
  "spotify",
  "gallery",
] as const;

export type PlaygroundWidgetType = (typeof PLAYGROUND_WIDGET_TYPES)[number];

export type PlaygroundCell = {
  x: number;
  y: number;
};

export type PlaygroundWidget = PlaygroundCell & {
  id: string;
  size: CardSize;
  type: PlaygroundWidgetType;
};

export type PlaygroundState = {
  nextId: number;
  widgets: readonly PlaygroundWidget[];
};

// Mirrors the app widget models' `sizes` (see features/home/widgets/*/model.ts)
// minus `1x1`: every demo card is at least 2x2 so its drag handle, resize and
// remove controls fit on the 4-column grid at 360px.
const PLAYGROUND_SIZES: Record<PlaygroundWidgetType, readonly CardSize[]> = {
  text: ["2x2", "2x4", "4x2", "4x4"],
  link: ["2x2", "2x4", "4x2"],
  image: ["2x2", "2x4", "4x2", "4x4"],
  spotify: ["4x2", "4x4"],
  gallery: ["2x2", "4x2", "4x4"],
};

const PLAYGROUND_DEFAULT_SIZES: Record<PlaygroundWidgetType, CardSize> = {
  text: "2x2",
  link: "2x2",
  image: "2x2",
  spotify: "4x2",
  gallery: "2x2",
};

const INITIAL_WIDGETS: readonly PlaygroundWidget[] = [
  { id: "widget-1", size: "2x2", type: "text", x: 0, y: 0 },
  { id: "widget-2", size: "2x2", type: "image", x: 2, y: 0 },
  { id: "widget-3", size: "2x2", type: "link", x: 2, y: 2 },
];

const MIN_ROWS = 4;

export function createInitialState(): PlaygroundState {
  return {
    nextId: INITIAL_WIDGETS.length + 1,
    widgets: INITIAL_WIDGETS.map((widget) => ({ ...widget })),
  };
}

export function resetState(): PlaygroundState {
  return createInitialState();
}

export function isPlaygroundFull(state: PlaygroundState): boolean {
  return state.widgets.length >= PLAYGROUND_MAX_WIDGETS;
}

export function getPlaygroundSpan(size: CardSize): {
  width: number;
  height: number;
} {
  return getSpan(size, PLAYGROUND_COLUMNS);
}

export function getPlaygroundRowCount(
  widgets: readonly PlaygroundWidget[],
): number {
  return widgets.reduce(
    (rows, widget) =>
      Math.max(rows, widget.y + getPlaygroundSpan(widget.size).height),
    MIN_ROWS,
  );
}

export function getPlaygroundSizes(
  type: PlaygroundWidgetType,
): readonly CardSize[] {
  return PLAYGROUND_SIZES[type];
}

export function canPlaceWidget(
  state: PlaygroundState,
  widgetId: string | null,
  cell: PlaygroundCell,
  size: CardSize,
): boolean {
  if (!Number.isInteger(cell.x) || !Number.isInteger(cell.y)) {
    return false;
  }

  const span = getPlaygroundSpan(size);

  if (cell.x < 0 || cell.y < 0 || cell.x + span.width > PLAYGROUND_COLUMNS) {
    return false;
  }

  const candidate = {
    x: cell.x,
    y: cell.y,
    width: span.width,
    height: span.height,
  };

  return state.widgets.every((widget) => {
    if (widget.id === widgetId) {
      return true;
    }

    const otherSpan = getPlaygroundSpan(widget.size);

    return !rectsOverlap(candidate, {
      x: widget.x,
      y: widget.y,
      width: otherSpan.width,
      height: otherSpan.height,
    });
  });
}

export function addWidget(
  state: PlaygroundState,
  type: PlaygroundWidgetType,
): PlaygroundState {
  if (isPlaygroundFull(state)) {
    return state;
  }

  const size = PLAYGROUND_DEFAULT_SIZES[type];
  const span = getPlaygroundSpan(size);
  const cell = findFirstFreeCell(state.widgets, span.width, span.height);

  if (!cell || !canPlaceWidget(state, null, cell, size)) {
    return state;
  }

  const id = `widget-${state.nextId}`;

  return {
    nextId: state.nextId + 1,
    widgets: [...state.widgets, { id, size, type, x: cell.x, y: cell.y }],
  };
}

export function moveWidget(
  state: PlaygroundState,
  id: string,
  targetCell: PlaygroundCell,
): PlaygroundState {
  const widget = state.widgets.find((entry) => entry.id === id);

  if (!widget) {
    return state;
  }

  if (targetCell.x === widget.x && targetCell.y === widget.y) {
    return state;
  }

  if (!canPlaceWidget(state, id, targetCell, widget.size)) {
    return state;
  }

  return {
    ...state,
    widgets: state.widgets.map((entry) =>
      entry.id === id ? { ...entry, x: targetCell.x, y: targetCell.y } : entry,
    ),
  };
}

export function resizeWidget(
  state: PlaygroundState,
  id: string,
  nextSize: CardSize,
): PlaygroundState {
  const widget = state.widgets.find((entry) => entry.id === id);

  if (!widget) {
    return state;
  }

  if (widget.size === nextSize) {
    return state;
  }

  if (!PLAYGROUND_SIZES[widget.type].includes(nextSize)) {
    return state;
  }

  if (!canPlaceWidget(state, id, { x: widget.x, y: widget.y }, nextSize)) {
    return state;
  }

  return {
    ...state,
    widgets: state.widgets.map((entry) =>
      entry.id === id ? { ...entry, size: nextSize } : entry,
    ),
  };
}

export function nextWidgetSize(
  type: PlaygroundWidgetType,
  size: CardSize,
): CardSize {
  const sizes = PLAYGROUND_SIZES[type];
  const index = sizes.indexOf(size);

  if (index < 0) {
    return sizes[0];
  }

  return sizes[(index + 1) % sizes.length];
}

export function cycleWidgetSize(
  state: PlaygroundState,
  id: string,
): PlaygroundState {
  const widget = state.widgets.find((entry) => entry.id === id);

  if (!widget) {
    return state;
  }

  return resizeWidget(state, id, nextWidgetSize(widget.type, widget.size));
}

export function removeWidget(
  state: PlaygroundState,
  id: string,
): PlaygroundState {
  if (!state.widgets.some((widget) => widget.id === id)) {
    return state;
  }

  return {
    ...state,
    widgets: state.widgets.filter((widget) => widget.id !== id),
  };
}

type Rect = {
  height: number;
  width: number;
  x: number;
  y: number;
};

function findFirstFreeCell(
  widgets: readonly PlaygroundWidget[],
  width: number,
  height: number,
): PlaygroundCell | null {
  const maxY = widgets.reduce(
    (bottom, widget) =>
      Math.max(bottom, widget.y + getPlaygroundSpan(widget.size).height),
    0,
  );

  for (let y = 0; y <= maxY; y += 1) {
    for (let x = 0; x <= PLAYGROUND_COLUMNS - width; x += 1) {
      const candidate = { x, y, width, height };

      const blocked = widgets.some((widget) => {
        const span = getPlaygroundSpan(widget.size);

        return rectsOverlap(candidate, {
          x: widget.x,
          y: widget.y,
          width: span.width,
          height: span.height,
        });
      });

      if (!blocked) {
        return { x, y };
      }
    }
  }

  return null;
}

function rectsOverlap(first: Rect, second: Rect): boolean {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}
