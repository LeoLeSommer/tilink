import {
  addCardToGrid,
  CARD_SIZES,
  createInitialCards,
  findFirstFreeCell,
  getCardRect,
  getColumnCount,
  getGridHeight,
  getGridMetrics,
  getSpan,
  moveCards,
  normalizeCards,
  createLayoutFromWidgets,
  reorderCards,
  resizeCards,
  resolveLayout,
  resolveTargetCell,
  sortCardsByReadingOrder,
  type CardSize,
  type GridCard,
  type GridLayout,
} from "@/features/home/helpers/gridLayout";

function card(id: string, size: CardSize, x: number, y: number): GridCard {
  return { id, size, x, y };
}

function placementMap(layout: GridLayout) {
  return new Map(
    layout.placements.map((placement) => [placement.id, placement]),
  );
}

function rectanglesOverlap(
  first: { x: number; y: number; width: number; height: number },
  second: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

function expectValidLayout(layout: GridLayout, cards: GridCard[]) {
  expect(layout.placements.map((placement) => placement.id).sort()).toEqual(
    cards.map((item) => item.id).sort(),
  );

  for (const placement of layout.placements) {
    const source = cards.find((item) => item.id === placement.id) as GridCard;
    const span = getSpan(source.size, layout.columns);

    expect(placement.width).toBe(span.width);
    expect(placement.height).toBe(span.height);
    expect(placement.x).toBeGreaterThanOrEqual(0);
    expect(placement.y).toBeGreaterThanOrEqual(0);
    expect(placement.x + placement.width).toBeLessThanOrEqual(layout.columns);
  }

  for (let first = 0; first < layout.placements.length; first += 1) {
    for (
      let second = first + 1;
      second < layout.placements.length;
      second += 1
    ) {
      expect(
        rectanglesOverlap(layout.placements[first], layout.placements[second]),
      ).toBe(false);
    }
  }
}

describe("grid metrics", () => {
  it("uses four columns below the breakpoint", () => {
    expect(getColumnCount(767)).toBe(4);
    expect(getColumnCount(390)).toBe(4);
  });

  it("uses eight columns at and above the breakpoint", () => {
    expect(getColumnCount(768)).toBe(8);
    expect(getColumnCount(1440)).toBe(8);
  });

  it("computes square cells that account for padding and gaps", () => {
    const metrics = getGridMetrics(390);

    expect(metrics.columns).toBe(4);
    expect(metrics.cellSize).toBe(80.5);
    expect(metrics.contentWidth).toBe(390);
  });

  it("caps content width without changing the column count", () => {
    const metrics = getGridMetrics(1440, 800);

    expect(metrics.columns).toBe(8);
    expect(metrics.contentWidth).toBe(800);
    expect(metrics.cellSize).toBe(85.5);
  });
});

describe("card sizes", () => {
  it("clamps widths to the available columns", () => {
    expect(getSpan("4x4", 2)).toEqual({ width: 2, height: 4 });
    expect(getSpan("2x2", 1)).toEqual({ width: 1, height: 2 });
  });
});

describe("createInitialCards", () => {
  it("places cards compactly in reading order", () => {
    const cards = createInitialCards(
      [
        { id: "a", size: "1x1" },
        { id: "b", size: "1x1" },
        { id: "c", size: "1x1" },
      ],
      2,
    );

    expect(cards).toEqual([
      { id: "a", size: "1x1", x: 0, y: 0 },
      { id: "b", size: "1x1", x: 1, y: 0 },
      { id: "c", size: "1x1", x: 0, y: 1 },
    ]);
  });

  it("is deterministic", () => {
    const specs = [
      { id: "a", size: "4x4" as const },
      { id: "b", size: "2x4" as const },
      { id: "c", size: "4x2" as const },
      { id: "d", size: "1x1" as const },
    ];

    expect(createInitialCards(specs, 4)).toEqual(createInitialCards(specs, 4));
  });
});

describe("resolveLayout", () => {
  it("returns an empty layout for no cards", () => {
    expect(resolveLayout([], 4)).toEqual({
      columns: 4,
      placements: [],
      rowCount: 0,
    });
  });

  it("pulls cards up when nothing blocks them", () => {
    const cards = [
      card("a", "1x1", 0, 0),
      card("b", "1x1", 1, 0),
      card("c", "1x1", 0, 5),
    ];
    const layout = resolveLayout(cards, 2);
    const placements = placementMap(layout);

    expect(placements.get("a")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("b")).toMatchObject({ x: 1, y: 0 });
    expect(placements.get("c")).toMatchObject({ x: 0, y: 1 });
    expect(layout.rowCount).toBe(2);
    expectValidLayout(layout, cards);
  });

  it("leaves a hole when a wide card is blocked", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "2x2", 0, 1)];
    const layout = resolveLayout(cards, 2);
    const placements = placementMap(layout);

    expect(placements.get("a")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("b")).toMatchObject({ x: 0, y: 1 });
    expect(layout.rowCount).toBe(3);
  });

  it("stops a card right below its blocker", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 0, 4)];
    const placements = placementMap(resolveLayout(cards, 2));

    expect(placements.get("b")).toMatchObject({ x: 0, y: 1 });
  });

  it("pushes an overlapping card down", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 0, 0)];
    const layout = resolveLayout(cards, 2);
    const placements = placementMap(layout);

    expect(placements.get("a")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("b")).toMatchObject({ x: 0, y: 1 });
    expectValidLayout(layout, cards);
  });

  it("pulls side-by-side cards up independently", () => {
    const cards = [card("a", "1x1", 0, 5), card("b", "1x1", 1, 3)];
    const placements = placementMap(resolveLayout(cards, 2));

    expect(placements.get("a")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("b")).toMatchObject({ x: 1, y: 0 });
  });

  it("clamps positions to the available columns", () => {
    const cards = [card("a", "4x2", 3, 0), card("b", "1x1", 9, 0)];
    const layout = resolveLayout(cards, 4);

    expectValidLayout(layout, cards);
    expect(placementMap(layout).get("a")).toMatchObject({ x: 0, y: 0 });
    expect(placementMap(layout).get("b")).toMatchObject({ x: 3, y: 2 });
  });

  it("is deterministic", () => {
    const cards = [
      card("a", "2x4", 0, 0),
      card("b", "4x2", 1, 1),
      card("c", "1x1", 0, 2),
      card("d", "4x4", 2, 1),
    ];

    expect(resolveLayout(cards, 4)).toEqual(resolveLayout(cards, 4));
  });

  it("never creates overlaps for two cards in any configuration", () => {
    for (const firstSize of CARD_SIZES) {
      for (const secondSize of CARD_SIZES) {
        for (let firstX = 0; firstX < 4; firstX += 1) {
          for (let firstY = 0; firstY < 3; firstY += 1) {
            for (let secondX = 0; secondX < 4; secondX += 1) {
              for (let secondY = 0; secondY < 3; secondY += 1) {
                const cards = [
                  card("a", firstSize, firstX, firstY),
                  card("b", secondSize, secondX, secondY),
                ];
                const layout = resolveLayout(cards, 4);

                expectValidLayout(layout, cards);
                expect(placementMap(layout).get("a")).toMatchObject({
                  x: Math.min(firstX, 4 - getSpan(firstSize, 4).width),
                });

                for (const placement of layout.placements) {
                  if (placement.y === 0) {
                    continue;
                  }

                  const blocked = layout.placements.some(
                    (other) =>
                      other.id !== placement.id &&
                      other.x < placement.x + placement.width &&
                      other.x + other.width > placement.x &&
                      other.y + other.height === placement.y,
                  );

                  expect(blocked).toBe(true);
                }
              }
            }
          }
        }
      }
    }
  });
});

describe("moveCards", () => {
  it("lets a moved card rise when nothing blocks it", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 0, 1)];
    const moved = moveCards(cards, "a", 1, 3, 2);
    const layout = resolveLayout(moved, 2);
    const placements = placementMap(layout);

    expect(placements.get("a")).toMatchObject({ x: 1, y: 0 });
    expect(placements.get("b")).toMatchObject({ x: 0, y: 0 });
  });

  it("takes the target cell and pushes its occupant down", () => {
    const cards = [card("a", "1x1", 0, 1), card("b", "1x1", 0, 0)];
    const moved = moveCards(cards, "a", 0, 0, 2);
    const placements = placementMap(resolveLayout(moved, 2));

    expect(placements.get("a")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("b")).toMatchObject({ x: 0, y: 1 });
  });

  it("can be moved to the very top above an existing card", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 0, 1)];
    const moved = moveCards(cards, "b", 0, 0, 2);
    const placements = placementMap(resolveLayout(moved, 2));

    expect(placements.get("b")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("a")).toMatchObject({ x: 0, y: 1 });
  });

  it("still rises when the target is lower and unblocked", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 0, 5)];
    const moved = moveCards(cards, "b", 0, 5, 2);
    const placements = placementMap(resolveLayout(moved, 2));

    expect(placements.get("b")).toMatchObject({ x: 0, y: 1 });
  });

  it("clamps a moved card to the available columns", () => {
    const cards = [card("a", "2x2", 0, 0)];
    const moved = moveCards(cards, "a", 3, 0, 4);
    const placements = placementMap(resolveLayout(moved, 4));

    expect(placements.get("a")).toMatchObject({ x: 2, y: 0 });
  });
});

describe("reorderCards", () => {
  const mixedDesktop = [
    card("card-1", "2x2", 0, 0),
    card("card-2", "2x4", 2, 0),
    card("card-3", "4x2", 4, 0),
  ];

  it("moves a mixed-size card around its neighbour and keeps the announced order", () => {
    const next = reorderCards(mixedDesktop, "card-2", 1, 8);

    expect(next).not.toBeNull();
    expect(
      sortCardsByReadingOrder(next as GridCard[]).map((item) => item.id),
    ).toEqual(["card-1", "card-3", "card-2"]);
    expectValidLayout(resolveLayout(next as GridCard[], 8), next as GridCard[]);
    expect(next?.find((item) => item.id === "card-2")).toMatchObject({
      x: 6,
      y: 0,
    });
  });

  it("packs the moved order on the mobile columns too", () => {
    const next = reorderCards(mixedDesktop, "card-2", 1, 4);

    expect(next).not.toBeNull();
    expect(
      sortCardsByReadingOrder(next as GridCard[]).map((item) => item.id),
    ).toEqual(["card-1", "card-3", "card-2"]);
    expectValidLayout(resolveLayout(next as GridCard[], 4), next as GridCard[]);
    expect(next?.find((item) => item.id === "card-3")).toMatchObject({
      x: 0,
      y: 2,
    });
    expect(next?.find((item) => item.id === "card-2")).toMatchObject({
      x: 0,
      y: 4,
    });
  });

  it("swaps same-size neighbours in both directions", () => {
    const cards = [
      card("card-1", "2x2", 0, 0),
      card("card-2", "2x2", 2, 0),
      card("card-3", "2x2", 4, 0),
    ];
    const later = reorderCards(cards, "card-2", 1, 8) as GridCard[];
    const earlier = reorderCards(cards, "card-3", -1, 8) as GridCard[];

    expect(sortCardsByReadingOrder(later).map((item) => item.id)).toEqual([
      "card-1",
      "card-3",
      "card-2",
    ]);
    expect(sortCardsByReadingOrder(earlier).map((item) => item.id)).toEqual([
      "card-1",
      "card-3",
      "card-2",
    ]);
    expectValidLayout(resolveLayout(later, 8), later);
    expectValidLayout(resolveLayout(earlier, 8), earlier);
  });

  it("refuses to move the first card earlier or the last card later", () => {
    expect(reorderCards(mixedDesktop, "card-1", -1, 8)).toBeNull();
    expect(reorderCards(mixedDesktop, "card-3", 1, 8)).toBeNull();
    expect(reorderCards(mixedDesktop, "card-9", 1, 8)).toBeNull();
  });

  it("is deterministic and preserves the input card array order", () => {
    const first = reorderCards(mixedDesktop, "card-2", 1, 8) as GridCard[];
    const second = reorderCards(mixedDesktop, "card-2", 1, 8) as GridCard[];

    expect(first).toEqual(second);
    expect(first.map((item) => item.id)).toEqual(
      mixedDesktop.map((item) => item.id),
    );
  });
});

describe("resizeCards", () => {
  it("keeps a growing card in place and pushes the others down", () => {
    const cards = [
      card("a", "1x1", 0, 0),
      card("b", "1x1", 1, 0),
      card("c", "1x1", 0, 1),
      card("d", "1x1", 1, 1),
    ];
    const resized = resizeCards(cards, "a", "2x2", 2);
    const layout = resolveLayout(resized, 2);
    const placements = placementMap(layout);
    const active = resized.find((item) => item.id === "a") as GridCard;

    expect(active).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("b")?.y).toBe(2);
    expect(placements.get("c")?.y).toBe(2);
    expect(placements.get("d")?.y).toBe(3);
    expectValidLayout(layout, resized);
  });

  it("lets the other cards rise back when shrinking", () => {
    const cards = [
      card("a", "2x2", 0, 0),
      card("b", "1x1", 0, 2),
      card("c", "1x1", 1, 2),
    ];
    const resized = resizeCards(cards, "a", "1x1", 2);
    const layout = resolveLayout(resized, 2);
    const placements = placementMap(layout);

    expect(placements.get("a")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("c")).toMatchObject({ x: 1, y: 0 });
    expect(placements.get("b")).toMatchObject({ x: 0, y: 1 });
  });

  it("clamps a growing card to the available columns", () => {
    const cards = [card("a", "1x1", 3, 0)];
    const resized = resizeCards(cards, "a", "2x2", 4);
    const placements = placementMap(resolveLayout(resized, 4));

    expect(placements.get("a")).toMatchObject({ x: 2, y: 0 });
  });

  it("keeps the resized card on top when it grows into a neighbour", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 1, 0)];
    const resized = resizeCards(cards, "b", "2x2", 2);
    const placements = placementMap(resolveLayout(resized, 2));

    expect(placements.get("b")).toMatchObject({ x: 0, y: 0 });
    expect(placements.get("a")).toMatchObject({ x: 0, y: 2 });
  });
});

describe("normalizeCards", () => {
  it("returns the same array when positions are already valid", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 1, 0)];

    expect(normalizeCards(cards, 2)).toBe(cards);
  });

  it("resolves positions after losing columns", () => {
    const cards = [
      card("a", "1x1", 0, 0),
      card("b", "1x1", 2, 0),
      card("c", "1x1", 3, 0),
    ];
    const normalized = normalizeCards(cards, 2);

    expectValidLayout(resolveLayout(normalized, 2), normalized);
    expect(normalized.every((item) => item.x >= 0 && item.x < 2)).toBe(true);
  });
});

describe("findFirstFreeCell", () => {
  it("returns the origin for an empty layout", () => {
    expect(findFirstFreeCell(resolveLayout([], 4), 2, 2)).toEqual({
      x: 0,
      y: 0,
    });
  });

  it("finds the first free 2x2 area below occupied rows", () => {
    const cards = [card("a", "2x2", 0, 0), card("b", "2x2", 2, 0)];

    expect(findFirstFreeCell(resolveLayout(cards, 4), 2, 2)).toEqual({
      x: 0,
      y: 2,
    });
  });

  it("matches where addCardToGrid places a new 2x2 card", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "2x4", 1, 0)];
    const cell = findFirstFreeCell(resolveLayout(cards, 4), 2, 2);
    const next = addCardToGrid(cards, 4, "new");
    const added = next.find((item) => item.id === "new") as GridCard;

    expect(added).toMatchObject(cell);
  });
});

describe("addCardToGrid", () => {
  it("fills the first free cell", () => {
    const cards = [card("a", "1x1", 0, 0), card("b", "1x1", 0, 1)];
    const next = addCardToGrid(cards, 4, "new");
    const added = next.find((item) => item.id === "new") as GridCard;

    expect(added).toMatchObject({ x: 1, y: 0 });
    expectValidLayout(resolveLayout(next, 4), next);
  });

  it("starts a new row when the grid is full", () => {
    const cards = [card("a", "2x2", 0, 0), card("b", "2x2", 2, 0)];
    const next = addCardToGrid(cards, 4, "new");
    const added = next.find((item) => item.id === "new") as GridCard;

    expect(added).toMatchObject({ x: 0, y: 2 });
  });

  it("keeps the new card at the add slot when the grid has holes", () => {
    const cards = [
      card("a", "2x2", 2, 6),
      card("b", "4x4", 0, 12),
      card("c", "2x2", 0, 10),
      card("d", "2x2", 2, 16),
    ];
    const slot = findFirstFreeCell(resolveLayout(cards, 4), 2, 2);
    const next = addCardToGrid(cards, 4, "new");
    const added = next.find((item) => item.id === "new") as GridCard;
    const placement = placementMap(resolveLayout(next, 4)).get("new");

    expect(slot).toEqual({ x: 0, y: 6 });
    expect(added).toMatchObject(slot);
    expect(placement).toMatchObject(slot);
  });
});

describe("createLayoutFromWidgets", () => {
  it("uses the other layout sizes and fills holes compactly", () => {
    const desktop = [
      card("a", "2x2", 0, 0),
      card("b", "2x4", 2, 0),
      card("c", "2x2", 4, 0),
      card("d", "4x2", 4, 2),
    ];
    const ids = desktop.map((item) => item.id);

    const mobile = createLayoutFromWidgets(ids, desktop, 4);

    expect(mobile.map((item) => [item.id, item.size])).toEqual([
      ["b", "2x4"],
      ["d", "4x2"],
      ["a", "2x2"],
      ["c", "2x2"],
    ]);
    expectValidLayout(resolveLayout(mobile, 4), mobile);
    expect(mobile).toEqual(createInitialCards(mobile, 4));

    const back = createLayoutFromWidgets(ids, mobile, 8);

    expect(back.map((item) => [item.id, item.size])).toEqual([
      ["b", "2x4"],
      ["d", "4x2"],
      ["a", "2x2"],
      ["c", "2x2"],
    ]);
    expectValidLayout(resolveLayout(back, 8), back);
  });

  it("falls back to 2x2 for widgets without a source card", () => {
    const layout = createLayoutFromWidgets(["card-1", "card-2"], null, 4);

    expect(layout).toEqual([
      { id: "card-1", size: "2x2", x: 0, y: 0 },
      { id: "card-2", size: "2x2", x: 2, y: 0 },
    ]);
  });

  it("is deterministic", () => {
    const cards = [
      card("a", "2x2", 2, 0),
      card("b", "4x2", 0, 2),
      card("c", "2x4", 6, 0),
    ];
    const ids = cards.map((item) => item.id);

    expect(createLayoutFromWidgets(ids, cards, 4)).toEqual(
      createLayoutFromWidgets(ids, cards, 4),
    );
  });
});

describe("grid geometry", () => {
  it("computes card rectangles including spans and gaps", () => {
    const metrics = getGridMetrics(390);

    expect(
      getCardRect({ id: "a", x: 1, y: 1, width: 1, height: 2 }, metrics),
    ).toEqual({
      x: 108.5,
      y: 108.5,
      width: 80.5,
      height: 173,
    });
  });

  it("gives a 2x2 card the visual size of a legacy 1x1 card", () => {
    const metrics = getGridMetrics(390);

    expect(
      getCardRect({ id: "a", x: 0, y: 0, width: 2, height: 2 }, metrics),
    ).toMatchObject({ width: 173, height: 173 });
  });

  it("computes content height for the last row", () => {
    const metrics = getGridMetrics(390);
    const cards = createInitialCards(
      [
        { id: "a", size: "1x1" },
        { id: "b", size: "1x1" },
        { id: "c", size: "1x1" },
      ],
      2,
    );

    expect(getGridHeight(resolveLayout(cards, 2), metrics)).toBe(205);
  });

  it("returns zero height for an empty grid", () => {
    expect(getGridHeight(resolveLayout([], 2), getGridMetrics(390))).toBe(0);
  });
});

describe("resolveTargetCell", () => {
  const cellSize = 173;
  const gap = 12;
  const padding = 16;
  const step = cellSize + gap;

  it("maps the card origin to its cell", () => {
    expect(
      resolveTargetCell(
        padding + 40,
        padding + 40,
        40,
        40,
        cellSize,
        gap,
        padding,
        4,
        1,
      ),
    ).toEqual({ x: 0, y: 0 });
  });

  it("maps the next cell correctly", () => {
    expect(
      resolveTargetCell(
        padding + step + 40,
        padding + 2 * step + 40,
        40,
        40,
        cellSize,
        gap,
        padding,
        4,
        1,
      ),
    ).toEqual({ x: 1, y: 2 });
  });

  it("rounds to the nearest cell", () => {
    const almostHalf = Math.floor(step / 2) - 1;
    const pastHalf = Math.ceil(step / 2) + 1;

    expect(
      resolveTargetCell(
        padding + almostHalf,
        padding,
        0,
        0,
        cellSize,
        gap,
        padding,
        4,
        1,
      ).x,
    ).toBe(0);
    expect(
      resolveTargetCell(
        padding + pastHalf,
        padding,
        0,
        0,
        cellSize,
        gap,
        padding,
        4,
        1,
      ).x,
    ).toBe(1);
  });

  it("clamps wide cards to the last possible column", () => {
    expect(
      resolveTargetCell(
        padding + 6 * step,
        padding,
        0,
        0,
        cellSize,
        gap,
        padding,
        4,
        2,
      ).x,
    ).toBe(2);
  });

  it("never returns a negative row", () => {
    expect(
      resolveTargetCell(padding, -500, 0, 0, cellSize, gap, padding, 4, 1).y,
    ).toBe(0);
  });

  it("returns the origin when cells have no size", () => {
    expect(resolveTargetCell(100, 100, 0, 0, 0, 0, 0, 4, 1)).toEqual({
      x: 0,
      y: 0,
    });
  });
});
