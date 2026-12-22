export const GRID_BREAKPOINT = 768;
export const GRID_GAP = 12;
export const GRID_PADDING = 16;
export const MOBILE_COLUMNS = 4;
export const DESKTOP_COLUMNS = 8;

export const CARD_SIZES = ["1x1", "2x2", "2x4", "4x2", "4x4"] as const;

export type CardSize = (typeof CARD_SIZES)[number];

export type GridMode = "mobile" | "desktop";

export type GridCard = {
  id: string;
  size: CardSize;
  x: number;
  y: number;
};

export type InitialCard = {
  id: string;
  size: CardSize;
};

export type Cell = {
  x: number;
  y: number;
};

export type Placement = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type GridLayout = {
  columns: number;
  placements: Placement[];
  rowCount: number;
};

export type GridMetrics = {
  columns: number;
  cellSize: number;
  gap: number;
  padding: number;
  contentWidth: number;
};

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Point = {
  x: number;
  y: number;
};

const SIZE_SPANS: Record<CardSize, { width: number; height: number }> = {
  "1x1": { width: 1, height: 1 },
  "2x2": { width: 2, height: 2 },
  "2x4": { width: 2, height: 4 },
  "4x2": { width: 4, height: 2 },
  "4x4": { width: 4, height: 4 },
};

export function getColumnCount(windowWidth: number): number {
  return windowWidth >= GRID_BREAKPOINT ? DESKTOP_COLUMNS : MOBILE_COLUMNS;
}

export function getGridMode(columns: number): GridMode {
  return columns <= MOBILE_COLUMNS ? "mobile" : "desktop";
}

export function getVisualCellSize(
  contentWidth: number,
  visualColumns: number,
): number {
  const safeColumns = Math.max(1, visualColumns);
  const availableWidth =
    Math.max(0, contentWidth) - GRID_PADDING * 2 - GRID_GAP * (safeColumns - 1);

  return Math.max(0, Math.floor(availableWidth / safeColumns));
}

export function getVisualSpanSize(
  visualCellSize: number,
  visualColumns: number,
): number {
  if (visualColumns <= 0) {
    return 0;
  }

  return visualColumns * visualCellSize + (visualColumns - 1) * GRID_GAP;
}

export function getGridMetrics(
  windowWidth: number,
  maxContentWidth: number = windowWidth,
): GridMetrics {
  const safeWidth = Math.max(0, windowWidth);
  const columns = getColumnCount(safeWidth);
  const contentWidth = Math.min(safeWidth, Math.max(0, maxContentWidth));
  const visualColumns = columns / 2;
  const visualCellSize = getVisualCellSize(contentWidth, visualColumns);
  const cellSize = Math.max(0, (visualCellSize - GRID_GAP) / 2);

  return {
    columns,
    cellSize,
    gap: GRID_GAP,
    padding: GRID_PADDING,
    contentWidth,
  };
}

export function getSpan(
  size: CardSize,
  columns: number,
): { width: number; height: number } {
  const span = SIZE_SPANS[size];

  return {
    width: Math.min(span.width, columns),
    height: span.height,
  };
}

export function createInitialCards(
  cards: readonly InitialCard[],
  columns: number,
): GridCard[] {
  const safeColumns = Math.max(1, columns);
  const occupied = new Set<string>();
  const placed: GridCard[] = [];

  for (const card of cards) {
    const span = getSpan(card.size, safeColumns);
    const cell = findFreeCell(occupied, safeColumns, span.width, span.height);

    occupy(occupied, cell.x, cell.y, span.width, span.height);
    placed.push({ id: card.id, size: card.size, x: cell.x, y: cell.y });
  }

  return placed;
}

export function resolveLayout(
  cards: readonly GridCard[],
  columns: number,
  priorityId?: string,
): GridLayout {
  const safeColumns = Math.max(1, columns);
  const queue = cards
    .map((card) => {
      const span = getSpan(card.size, safeColumns);

      return {
        id: card.id,
        x: clamp(card.x, 0, safeColumns - span.width),
        y: Math.max(0, card.y),
        width: span.width,
        height: span.height,
      };
    })
    .sort((first, second) => comparePlacements(first, second, priorityId));
  const placed: Placement[] = [];

  for (const entry of queue) {
    let y = 0;

    for (const other of placed) {
      if (horizontalOverlap(entry, other)) {
        y = Math.max(y, other.y + other.height);
      }
    }

    placed.push({ ...entry, y });
  }

  const byId = new Map(placed.map((placement) => [placement.id, placement]));
  const placements = cards.map((card) => byId.get(card.id) as Placement);
  const rowCount = placements.reduce(
    (max, placement) => Math.max(max, placement.y + placement.height),
    0,
  );

  return { columns: safeColumns, placements, rowCount };
}

export function normalizeCards(
  cards: readonly GridCard[],
  columns: number,
): GridCard[] {
  const layout = resolveLayout(cards, columns);
  const byId = new Map(
    layout.placements.map((placement) => [placement.id, placement]),
  );
  let changed = false;
  const next = cards.map((card) => {
    const placement = byId.get(card.id);

    if (!placement || (placement.x === card.x && placement.y === card.y)) {
      return card;
    }

    changed = true;
    return { ...card, x: placement.x, y: placement.y };
  });

  return changed ? next : (cards as GridCard[]);
}

export function moveCards(
  cards: readonly GridCard[],
  cardId: string,
  x: number,
  y: number,
  columns: number,
): GridCard[] {
  const moved = cards.map((card) =>
    card.id === cardId ? { ...card, x, y } : card,
  );

  return applyLayout(moved, columns, cardId);
}

export function sortCardsByReadingOrder(
  cards: readonly GridCard[],
): GridCard[] {
  return [...cards].sort(
    (first, second) =>
      first.y - second.y ||
      first.x - second.x ||
      first.id.localeCompare(second.id),
  );
}

export function reorderCards(
  cards: readonly GridCard[],
  cardId: string,
  direction: -1 | 1,
  columns: number,
): GridCard[] | null {
  const safeColumns = Math.max(1, columns);
  const ordered = sortCardsByReadingOrder(cards);
  const index = ordered.findIndex((card) => card.id === cardId);
  const target = index + direction;

  if (index < 0 || target < 0 || target >= ordered.length) {
    return null;
  }

  const swapped = [...ordered];
  const moved = swapped[index];

  swapped[index] = swapped[target];
  swapped[target] = moved;

  const packed = packShelves(swapped, safeColumns);
  const byId = new Map(packed.map((card) => [card.id, card]));

  return cards.map((card) => byId.get(card.id) ?? card);
}

export function resizeCards(
  cards: readonly GridCard[],
  cardId: string,
  size: CardSize,
  columns: number,
): GridCard[] {
  const resized = cards.map((card) =>
    card.id === cardId ? { ...card, size } : card,
  );

  return applyLayout(resized, columns, cardId);
}

export function findFirstFreeCell(
  layout: GridLayout,
  width: number,
  height: number,
): Cell {
  const occupied = new Set<string>();

  for (const placement of layout.placements) {
    occupy(
      occupied,
      placement.x,
      placement.y,
      placement.width,
      placement.height,
    );
  }

  return findFreeCell(occupied, layout.columns, width, height);
}

export function createLayoutFromWidgets(
  widgetIds: readonly string[],
  sourceCards: readonly GridCard[] | null,
  columns: number,
): GridCard[] {
  const widgetSet = new Set(widgetIds);
  const sizes = new Map(
    (sourceCards ?? []).map((card) => [card.id, card.size]),
  );
  const sourceIds = (sourceCards ?? [])
    .filter((card) => widgetSet.has(card.id))
    .sort((first, second) => {
      if (first.y !== second.y) {
        return first.y - second.y;
      }

      if (first.x !== second.x) {
        return first.x - second.x;
      }

      return compareCardIds(first.id, second.id);
    })
    .map((card) => card.id);
  const remaining = widgetIds
    .filter((id) => !sizes.has(id))
    .sort(compareCardIds);
  const ordered = [...sourceIds, ...remaining].map((id, index) => {
    const size = sizes.get(id) ?? "2x2";
    const span = getSpan(size, columns);

    return { id, size, index, area: span.width * span.height };
  });

  ordered.sort(
    (first, second) => second.area - first.area || first.index - second.index,
  );

  return createInitialCards(
    ordered.map(({ id, size }) => ({ id, size })),
    columns,
  );
}

function compareCardIds(first: string, second: string): number {
  return first.localeCompare(second, undefined, { numeric: true });
}

export function addCardToGrid(
  cards: readonly GridCard[],
  columns: number,
  id: string,
): GridCard[] {
  const normalized = normalizeCards(cards, columns);
  const layout = resolveLayout(normalized, columns);
  const cell = findFirstFreeCell(layout, 2, 2);

  return [...normalized, { id, size: "2x2" as const, x: cell.x, y: cell.y }];
}

export function getCardRect(placement: Placement, metrics: GridMetrics): Rect {
  return {
    x: metrics.padding + placement.x * (metrics.cellSize + metrics.gap),
    y: metrics.padding + placement.y * (metrics.cellSize + metrics.gap),
    width:
      placement.width * metrics.cellSize + (placement.width - 1) * metrics.gap,
    height:
      placement.height * metrics.cellSize +
      (placement.height - 1) * metrics.gap,
  };
}

export function getGridHeight(
  layout: GridLayout,
  metrics: GridMetrics,
): number {
  if (layout.rowCount === 0) {
    return 0;
  }

  return (
    layout.rowCount * metrics.cellSize +
    (layout.rowCount - 1) * metrics.gap +
    metrics.padding * 2
  );
}

export function resolveTargetCell(
  contentX: number,
  contentY: number,
  grabX: number,
  grabY: number,
  cellSize: number,
  gap: number,
  padding: number,
  columns: number,
  spanWidth: number,
): Cell {
  const step = cellSize + gap;

  if (step <= 0) {
    return { x: 0, y: 0 };
  }

  const rawX = Math.round((contentX - grabX - padding) / step);
  const rawY = Math.round((contentY - grabY - padding) / step);
  const maxX = Math.max(0, columns - spanWidth);

  return {
    x: Math.min(maxX, Math.max(0, rawX)),
    y: Math.max(0, rawY),
  };
}

function applyLayout(
  cards: readonly GridCard[],
  columns: number,
  priorityId?: string,
): GridCard[] {
  const layout = resolveLayout(cards, columns, priorityId);
  const byId = new Map(
    layout.placements.map((placement) => [placement.id, placement]),
  );

  return cards.map((card) => {
    const placement = byId.get(card.id);

    if (!placement) {
      return card;
    }

    return { ...card, x: placement.x, y: placement.y };
  });
}

function findFreeCell(
  occupied: ReadonlySet<string>,
  columns: number,
  width: number,
  height: number,
): Cell {
  for (let y = 0; ; y += 1) {
    for (let x = 0; x <= columns - width; x += 1) {
      if (!areaOccupied(occupied, x, y, width, height)) {
        return { x, y };
      }
    }
  }
}

function comparePlacements(
  first: Placement,
  second: Placement,
  priorityId?: string,
): number {
  if (first.y !== second.y) {
    return first.y - second.y;
  }

  if (priorityId) {
    if (first.id === priorityId && second.id !== priorityId) {
      return -1;
    }

    if (second.id === priorityId && first.id !== priorityId) {
      return 1;
    }
  }

  if (first.x !== second.x) {
    return first.x - second.x;
  }

  return first.id.localeCompare(second.id);
}

function horizontalOverlap(first: Rect, second: Rect): boolean {
  return first.x < second.x + second.width && first.x + first.width > second.x;
}

function areaOccupied(
  occupied: ReadonlySet<string>,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) {
      if (occupied.has(cellKey(column, row))) {
        return true;
      }
    }
  }

  return false;
}

function occupy(
  occupied: Set<string>,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) {
      occupied.add(cellKey(column, row));
    }
  }
}

function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function packShelves(
  ordered: readonly GridCard[],
  columns: number,
): GridCard[] {
  const placed: GridCard[] = [];
  let shelfY = 0;
  let shelfHeight = 0;
  let cursorX = 0;

  for (const card of ordered) {
    const span = getSpan(card.size, columns);

    if (cursorX > 0 && cursorX + span.width > columns) {
      shelfY += shelfHeight;
      shelfHeight = 0;
      cursorX = 0;
    }

    placed.push({ ...card, x: cursorX, y: shelfY });
    cursorX += span.width;
    shelfHeight = Math.max(shelfHeight, span.height);
  }

  return placed;
}
