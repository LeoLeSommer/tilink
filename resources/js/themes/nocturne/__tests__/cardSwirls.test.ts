import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  cardSvg,
  cornerSwash,
  curvedStaffMotif,
  profileSpraySvg,
  profileWing,
  squareCard,
} from "@/themes/nocturne/cardSwirls";

// Extract card-space coordinates only: Bravura outline path data lives inside
// transformed <g> / <path transform> nodes and is in staff-space units.
function sampleCurvePath(d: string): [number, number][] {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const pts: [number, number][] = [];

  if (nums.length < 4) {
    return pts;
  }

  if (nums.length === 4) {
    pts.push([nums[0], nums[1]], [nums[2], nums[3]]);

    return pts;
  }

  if (nums.length === 6) {
    const [x0, y0, cx, cy, x1, y1] = nums;

    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const mt = 1 - t;

      pts.push([
        mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
        mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
      ]);
    }

    return pts;
  }

  if (nums.length === 8) {
    const [x0, y0, c1x, c1y, c2x, c2y, x1, y1] = nums;

    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const mt = 1 - t;

      pts.push([
        mt ** 3 * x0 +
          3 * mt * mt * t * c1x +
          3 * mt * t * t * c2x +
          t ** 3 * x1,
        mt ** 3 * y0 +
          3 * mt * mt * t * c1y +
          3 * mt * t * t * c2y +
          t ** 3 * y1,
      ]);
    }

    return pts;
  }

  // Polyline path (M x y L x y ...): every coordinate pair is a vertex.
  for (let i = 0; i + 1 < nums.length; i += 2) {
    pts.push([nums[i], nums[i + 1]]);
  }

  return pts;
}

function cardSpacePoints(svg: string): [number, number][] {
  const pts: [number, number][] = [];

  for (const match of svg.matchAll(
    /<g transform="translate\(([-\d.]+)[ ,]+([-\d.]+)\)/g,
  )) {
    pts.push([Number(match[1]), Number(match[2])]);
  }

  const flat = svg.replace(/<g transform="[^"]*">[\s\S]*?<\/g>/g, "");

  for (const match of flat.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)"/g)) {
    pts.push([Number(match[1]), Number(match[2])]);
  }

  for (const match of flat.matchAll(/<polygon points="([^"]+)"/g)) {
    for (const pair of match[1].trim().split(/\s+/)) {
      const [x, y] = pair.split(",").map(Number);
      pts.push([x, y]);
    }
  }

  for (const tag of flat.match(/<path\b[^>]*>/g) ?? []) {
    const d = tag.match(/ d="([^"]+)"/)?.[1] ?? "";
    pts.push(...sampleCurvePath(d));
  }

  return pts;
}

describe("nocturne cardSwirls", () => {
  it("is deterministic and keyed by accentIndex % 6", () => {
    for (const variant of [0, 1, 2, 3, 4, 5]) {
      expect(cornerSwash(180, 180, variant)).toBe(
        cornerSwash(180, 180, variant),
      );
      expect(cornerSwash(180, 180, variant)).toBe(
        cornerSwash(180, 180, variant + 6),
      );
      expect(cornerSwash(180, 180, variant)).not.toBe(
        cornerSwash(180, 180, (variant + 1) % 6),
      );
    }

    for (const kind of ["square", "wide", "music"] as const) {
      const a = cardSvg(kind, 240, 160, 2);
      const b = cardSvg(kind, 240, 160, 2);

      expect(a).toBe(b);
    }

    expect(cardSvg("music", 240, 160, 0)).toBe("");
    expect(squareCard(172, 172, 0)).toContain("<svg");
  });

  it("carries float and drift wrapping groups with duration/delay and drift custom props", () => {
    const svg = cornerSwash(320, 160, 0);

    expect(svg).toContain(
      'class="theme-nocturne-anim theme-nocturne-card-float"',
    );
    expect(svg).toContain(
      'class="theme-nocturne-anim theme-nocturne-card-drift"',
    );
    expect(svg).toMatch(
      /class="[^"]*theme-nocturne-card-float" style="animation-duration:[\d.]+s;animation-delay:-?[\d.]+s"/,
    );
    expect(svg).toMatch(
      /--dx:-?[\d.]+px;--dy:-?[\d.]+px;--dr:-?[\d.]+deg;animation-duration:[\d.]+s;animation-delay:-?[\d.]+s/,
    );
    expect(svg).toContain('viewBox="0 0 320 160"');
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
  });

  it.each([
    [80, 80],
    [88, 88],
    [172, 172],
    [300, 120],
    [356, 172],
    [450, 450],
  ])(
    "keeps corner swash (%i x %i) motifs within card bounds and filet clearance",
    (w, h) => {
      for (let variant = 0; variant < 6; variant++) {
        const svg = cornerSwash(w, h, variant);
        const pts = cardSpacePoints(svg);

        expect(pts.length).toBeGreaterThan(10);

        for (const [x, y] of pts) {
          expect(x, `variant ${variant} x >= 10`).toBeGreaterThanOrEqual(10);
          expect(x, `variant ${variant} x <= w - 10`).toBeLessThanOrEqual(
            w - 10,
          );
          expect(y, `variant ${variant} y >= 10`).toBeGreaterThanOrEqual(10);
          expect(y, `variant ${variant} y <= h - 10`).toBeLessThanOrEqual(
            h - 10,
          );
        }
      }
    },
  );

  it.each([
    [172, 172],
    [356, 172],
    [300, 120],
  ])("keeps square/wide phrases (%i x %i) within the card box", (w, h) => {
    for (let variant = 0; variant < 6; variant++) {
      const svg = squareCard(w, h, variant);

      for (const [x, y] of cardSpacePoints(svg)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(w);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(h);
      }
    }
  });

  it("builds deterministic profile sprays and bottom-left wing clear of edges", () => {
    const left = profileSpraySvg("left");
    const right = profileSpraySvg("right");
    const wing = profileWing(360, 360);

    expect(left).toBe(profileSpraySvg("left"));
    expect(left).not.toBe(right);
    expect(left).toContain("theme-nocturne-card-float");
    expect(wing).toContain("theme-nocturne-card-drift");
    expect(wing).not.toMatch(/NaN|Infinity|undefined/);

    const motifLeft = profileSpraySvg("left");
    const motifRight = profileSpraySvg("right");

    for (const [inner, minX, maxX] of [
      [wing, 8, 352],
      [motifLeft, 10, 350],
      [motifRight, 10, 350],
    ] as const) {
      for (const [x, y] of cardSpacePoints(inner)) {
        expect(x).toBeGreaterThanOrEqual(minX);
        expect(x).toBeLessThanOrEqual(maxX);
        expect(y).toBeGreaterThanOrEqual(8);
        expect(y).toBeLessThanOrEqual(352);
      }
    }

    const motif = curvedStaffMotif({
      x0: 0,
      y0: 60,
      cx: 100,
      cy: 0,
      x1: 200,
      y1: 60,
      space: 4.2,
      color: "#8e2f44",
    });

    expect(motif).toBe(
      curvedStaffMotif({
        x0: 0,
        y0: 60,
        cx: 100,
        cy: 0,
        x1: 200,
        y1: 60,
        space: 4.2,
        color: "#8e2f44",
      }),
    );
    expect(motif).not.toContain("var(--");
  });
});

describe("nocturne Bravura glyph outlines", () => {
  const glyphsPath = join(
    process.cwd(),
    "resources",
    "js",
    "themes",
    "nocturne",
    "glyphs.ts",
  );
  const source = readFileSync(glyphsPath, "utf8");

  it("keeps the Bravura / Steinberg copyright and SIL OFL 1.1 header verbatim", () => {
    expect(
      source.startsWith(
        '/* Glyph outlines derived from Bravura & Bravura Text (c) Steinberg Media Technologies GmbH.\n * Licensed under the SIL Open Font License, Version 1.1 (https://openfontlicense.org).\n * Reserved Font Name "Bravura". Static vector path data in staff-space units (y down from SMuFL origin). */',
      ),
    ).toBe(true);
  });

  it("exports 25 static outlines with valid bounds and no font dependency", async () => {
    const { BRAVURA } = await import("@/themes/nocturne/glyphs");
    const names = Object.keys(BRAVURA);

    expect(names).toHaveLength(25);

    for (const name of names) {
      const glyph = BRAVURA[name as keyof typeof BRAVURA];

      expect(glyph.d.startsWith("M")).toBe(true);
      expect(glyph.d).not.toContain("NaN");
      expect(glyph.b).toHaveLength(4);
      expect(glyph.b[0]).toBeLessThanOrEqual(glyph.b[2]);
      expect(glyph.b[1]).toBeLessThanOrEqual(glyph.b[3]);
      expect(Number.isFinite(glyph.adv)).toBe(true);
    }

    expect(source).not.toContain("@font-face");
    expect(source).not.toContain(".otf");
  });
});
