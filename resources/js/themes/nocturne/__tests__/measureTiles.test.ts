import {
  MEASURE_LAYERS,
  mulberry32,
  renderTile,
  TILE_HEIGHT,
  TILE_WIDTH,
  type MeasureClef,
  type MeasureMotif,
} from "@/themes/nocturne/measureTiles";

const MOTIFS: MeasureMotif[] = [
  "chant",
  "arpege",
  "accords",
  "basse",
  "stacc",
  "baroque",
];

function barlineXs(svg: string): number[] {
  const group =
    svg.match(/<g data-layer="barlines">([\s\S]*?)<\/g>/)?.[1] ?? "";

  return [...group.matchAll(/<line x1="([^"]+)"/g)].map((match) =>
    Number(match[1]),
  );
}

describe("nocturne measureTiles (ink-only)", () => {
  it("is deterministic for the same seed and varies with the seed", () => {
    const a = renderTile({ motif: "chant", seed: 311, keySharps: 1 });
    const b = renderTile({ motif: "chant", seed: 311, keySharps: 1 });
    const c = renderTile({ motif: "chant", seed: 312, keySharps: 1 });

    expect(a.svg).toBe(b.svg);
    expect(a.elementBoxes).toEqual(b.elementBoxes);
    expect(a.svg).not.toBe(c.svg);
  });

  it("renders a 1024x256 periodic tile with barlines at x = 4 + k*256 and seamless wrap", () => {
    const tile = renderTile({ seed: 353 });

    expect(tile.width).toBe(TILE_WIDTH);
    expect(tile.height).toBe(TILE_HEIGHT);
    expect(tile.viewBox).toEqual([0, 0, 1024, 256]);
    expect(tile.svg).toContain(
      'width="1024" height="256" viewBox="0 0 1024 256"',
    );

    const xs = barlineXs(tile.svg);

    expect(xs).toEqual([4, 260, 516, 772]);

    // Wrap: next period starts at 1024, its first barline is at 1028 -> 256 px after 772.
    expect(1024 + xs[0] - xs[3]).toBe(256);
    expect(xs[1] - xs[0]).toBe(256);
    expect(xs[2] - xs[1]).toBe(256);
    expect(xs[3] - xs[2]).toBe(256);
  });

  it("contains no paper sheets, gradients, dynamics layer or hairpins layer", () => {
    for (const motif of MOTIFS) {
      const tile = renderTile({ motif, seed: 227, ink: "#fbe4b8" });

      expect(tile.svg).not.toContain("<defs>");
      expect(tile.svg).not.toContain("linearGradient");
      expect(tile.svg).not.toContain('fill="url(');
      expect(tile.svg).not.toContain('data-layer="dynamics"');
      expect(tile.svg).not.toContain('data-layer="hairpins"');
      expect(tile.svg).not.toMatch(/<rect[^>]*width="1024"/);
      expect("dynamics" in tile.elementBoxes).toBe(false);
      expect("hairpins" in tile.elementBoxes).toBe(false);
      expect(Object.keys(tile.elementBoxes).sort()).toEqual(
        [...MEASURE_LAYERS].sort(),
      );

      // Non-stem rects do not exist: every <rect> belongs to the stems layer.
      const withoutStems = tile.svg.replace(
        /<g data-layer="stems">[\s\S]*?<\/g>/g,
        "",
      );
      expect(withoutStems).not.toContain("<rect");

      // Staff is drawn inside the tile, above the vertical midpoint of the 256px tile.
      expect(tile.svg).toContain('data-layer="staff"');
      expect(tile.svg).toContain('data-layer="clefs"');
      expect(tile.svg).toContain('data-layer="text"');
    }
  });

  it("never emits NaN, Infinity or undefined and keeps ink inside the POT height", () => {
    for (const motif of MOTIFS) {
      for (const clef of ["treble", "bass"] as MeasureClef[]) {
        for (const seed of [211, 227, 239, 311, 337, 353, 367, 383]) {
          const tile = renderTile({
            motif,
            clef,
            seed,
            keySharps: clef === "treble" ? 2 : 0,
            keyFlats: clef === "bass" ? 2 : 0,
            space: 10.5,
            ink: "#2c1d11",
          });

          expect(tile.svg).not.toMatch(/NaN|Infinity|undefined/);
          expect(tile.inkBounds.y0).toBeGreaterThanOrEqual(0);
          expect(tile.inkBounds.y1).toBeLessThanOrEqual(TILE_HEIGHT);
          expect(
            tile.svgUrl.startsWith("data:image/svg+xml;charset=utf-8,"),
          ).toBe(true);
        }
      }
    }
  });

  it("provides a pure deterministic mulberry32 PRNG in [0, 1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);

    for (let i = 0; i < 64; i++) {
      const value = a();

      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
