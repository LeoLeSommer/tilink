import { BRAVURA, type BravuraGlyphName } from "./glyphs";

// Seamless periodic musical measure SVG tiles (1024x256, 4 bars of 4/4) in ink-only mode.
// Decorative abstract contours (no real musical excerpts), Bravura outlines (SIL OFL 1.1).
// Pure, deterministic, DOM-free. Barlines at x = 4 + k*256 (k=0..3): next period's barline
// at 1024 + 4 is exactly 256 px after 772 -> uniform bar spacing across texture wrap.
// No paper sheets/gradients, no dynamics layer, no hairpins layer.

export const TILE_WIDTH = 1024;
export const TILE_HEIGHT = 256;

export type MeasureMotif =
  | "chant"
  | "arpege"
  | "accords"
  | "basse"
  | "stacc"
  | "baroque";

export type MeasureClef = "treble" | "bass";

export type MeasureTileOptions = {
  motif: MeasureMotif;
  seed: number;
  clef: MeasureClef;
  keySharps: number;
  keyFlats: number;
  space: number;
  ink: string;
};

export type Box = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

export const MEASURE_LAYERS = [
  "staff",
  "ledgers",
  "clefs",
  "barlines",
  "stems",
  "beams",
  "flags",
  "accidentals",
  "noteheads",
  "dots",
  "slurs",
  "ornaments",
  "text",
] as const;

export type MeasureLayer = (typeof MEASURE_LAYERS)[number];

export type MeasureTileResult = {
  width: number;
  height: number;
  viewBox: readonly [number, number, number, number];
  inkBounds: Box;
  svg: string;
  svgUrl: string;
  elementBoxes: Record<MeasureLayer, Box[]>;
};

type LayerStore = Record<MeasureLayer, { svg: string[]; boxes: Box[] }>;

type Point = readonly [number, number];

type TileEvent = {
  bar: number;
  idx: number;
  x: number;
  dur: number;
  isRest: boolean;
  steps: number[];
  dots: number;
  group: number;
  stemUp: boolean;
  acc: "sharp" | "flat" | null;
  slurStart?: boolean;
  slurEnd?: boolean;
  fermata?: boolean;
  ornament?: BravuraGlyphName;
  headTop: number;
  headBottom: number;
  yTip: number;
  stemXLeft: number;
};

type SlurPlan = {
  open: TileEvent;
  close: TileEvent;
  members: TileEvent[];
  dir: number;
};

const DEFAULT_OPTIONS: MeasureTileOptions = {
  motif: "chant",
  seed: 101,
  clef: "treble",
  keySharps: 1,
  keyFlats: 0,
  space: 10.5,
  ink: "#2c1d11",
};

const f2 = (value: number): number => Math.round(value * 100) / 100;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;

  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function unionBox(a: Box | null, b: Box): Box {
  return a
    ? {
        x0: Math.min(a.x0, b.x0),
        y0: Math.min(a.y0, b.y0),
        x1: Math.max(a.x1, b.x1),
        y1: Math.max(a.y1, b.y1),
      }
    : { ...b };
}

function makeLayers(): LayerStore {
  const store = {} as LayerStore;

  for (const name of MEASURE_LAYERS) {
    store[name] = { svg: [], boxes: [] };
  }

  return store;
}

function push(
  layers: LayerStore,
  layer: MeasureLayer,
  markup: string,
  box: Box,
): void {
  layers[layer].svg.push(markup);
  layers[layer].boxes.push(box);
}

function lineEl(
  layers: LayerStore,
  layer: MeasureLayer,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  sw: number,
  ink: string,
): void {
  push(
    layers,
    layer,
    `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="${ink}" stroke-width="${f2(sw)}" stroke-linecap="butt"/>`,
    {
      x0: Math.min(x1, x2) - sw / 2,
      y0: Math.min(y1, y2) - sw / 2,
      x1: Math.max(x1, x2) + sw / 2,
      y1: Math.max(y1, y2) + sw / 2,
    },
  );
}

function rectEl(
  layers: LayerStore,
  layer: MeasureLayer,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: string,
): void {
  push(
    layers,
    layer,
    `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="${ink}"/>`,
    {
      x0: x,
      y0: y,
      x1: x + w,
      y1: y + h,
    },
  );
}

function polyEl(
  layers: LayerStore,
  layer: MeasureLayer,
  pts: Point[],
  ink: string,
): void {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);

  push(
    layers,
    layer,
    `<polygon points="${pts.map((p) => `${f2(p[0])},${f2(p[1])}`).join(" ")}" fill="${ink}"/>`,
    {
      x0: Math.min(...xs),
      y0: Math.min(...ys),
      x1: Math.max(...xs),
      y1: Math.max(...ys),
    },
  );
}

function circleEl(
  layers: LayerStore,
  layer: MeasureLayer,
  cx: number,
  cy: number,
  r: number,
  ink: string,
): void {
  push(
    layers,
    layer,
    `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r)}" fill="${ink}"/>`,
    { x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r },
  );
}

type GlyphMode = "top" | "bottom" | "center";

function glyphBoxEl(
  layers: LayerStore,
  layer: MeasureLayer,
  name: BravuraGlyphName,
  cx: number,
  cy: number,
  s: number,
  mode: GlyphMode,
  ink: string,
): Box {
  const glyph = BRAVURA[name];
  const b = glyph.b;
  const tx = cx - ((b[0] + b[2]) / 2) * s;
  let ty: number;

  if (mode === "top") {
    ty = cy - b[1] * s;
  } else if (mode === "bottom") {
    ty = cy - b[3] * s;
  } else {
    ty = cy - ((b[1] + b[3]) / 2) * s;
  }

  const box: Box = {
    x0: tx + b[0] * s,
    y0: ty + b[1] * s,
    x1: tx + b[2] * s,
    y1: ty + b[3] * s,
  };

  push(
    layers,
    layer,
    `<path d="${glyph.d}" fill="${ink}" transform="translate(${f2(tx)} ${f2(ty)}) scale(${s})"/>`,
    box,
  );

  return box;
}

function noteheadEl(
  layers: LayerStore,
  x: number,
  y: number,
  headType: "half" | "black",
  s: number,
  ink: string,
): void {
  const glyph =
    headType === "half" ? BRAVURA.noteheadHalf : BRAVURA.noteheadBlack;
  const b = glyph.b;
  const w = (b[2] - b[0]) * s;
  const tx = x - w / 2 - b[0] * s;
  const ty = y - ((b[1] + b[3]) / 2) * s;

  push(
    layers,
    "noteheads",
    `<path d="${glyph.d}" fill="${ink}" transform="translate(${f2(tx)} ${f2(ty)}) scale(${s})"/>`,
    {
      x0: tx + b[0] * s,
      y0: ty + b[1] * s,
      x1: tx + b[2] * s,
      y1: ty + b[3] * s,
    },
  );
}

function slurEl(
  layers: LayerStore,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  s: number,
  ink: string,
): void {
  const segments = 28;
  const topPts: Point[] = [];
  const botPts: Point[] = [];
  const wEnd = 0.1 * s;
  const wMid = 0.21 * s;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const mt = 1 - t;
    const px = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
    const py = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
    const dx = 2 * mt * (cx - x1) + 2 * t * (x2 - cx);
    const dy = 2 * mt * (cy - y1) + 2 * t * (y2 - cy);
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const half =
      (wEnd + (wMid - wEnd) * Math.pow(Math.sin(Math.PI * t), 0.75)) / 2;

    topPts.push([px + nx * half, py + ny * half]);
    botPts.push([px - nx * half, py - ny * half]);
  }

  polyEl(layers, "slurs", topPts.concat(botPts.reverse()), ink);
}

function solveSlurCY(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  dir: number,
  s: number,
  boxesObs: Box[],
): number {
  const mx = (x1 + x2) / 2;
  const clear = 0.85 * s;
  const thickHalf = 0.105 * s;
  const endBase = (y1 + y2) / 2;

  for (let step = 0; step < 26; step++) {
    const lift = 1.05 * s + step * 0.25 * s;
    const apexY = endBase + dir * lift;
    const cy = 2 * apexY - (y1 + y2) / 2;
    let ok = true;

    for (let i = 1; i < 36; i++) {
      const t = i / 36;
      const mt = 1 - t;
      const px = mt * mt * x1 + 2 * mt * t * mx + t * t * x2;
      const py = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;

      for (const ob of boxesObs) {
        if (px >= ob.x0 - 0.12 * s && px <= ob.x1 + 0.12 * s) {
          if (dir === -1 && py + thickHalf > ob.y0 - clear) {
            ok = false;
          }
          if (dir === 1 && py - thickHalf < ob.y1 + clear) {
            ok = false;
          }
        }
      }
    }

    if (ok) {
      return cy;
    }
  }

  return 2 * (endBase + dir * 4 * s) - (y1 + y2) / 2;
}

// Rhythms in ticks (quarter=32, eighth=16, dotted quarter=48): each sums to 128.
const RHYTHMS: readonly { ticks: number[]; groups: [number, number][] }[] = [
  {
    ticks: [32, 16, 16, 32, 16, 16],
    groups: [
      [1, 2],
      [4, 5],
    ],
  },
  {
    ticks: [16, 16, 16, 16, 32, 16, 16],
    groups: [
      [0, 3],
      [5, 6],
    ],
  },
  { ticks: [32, 32, 16, 16, 16, 16], groups: [[2, 5]] },
  { ticks: [16, 16, 16, 16, 32, 32], groups: [[0, 3]] },
  { ticks: [48, 16, 32, 32], groups: [] },
  { ticks: [32, 16, 16, 16, 16, 32], groups: [[1, 4]] },
  { ticks: [32, 32, 32, 32], groups: [] },
  { ticks: [64, 32, 32], groups: [] },
];

const BAR0_PATTERNS = [6, 7, 4] as const;

const CONTOURS: Record<
  MeasureMotif,
  { steps: number[]; range: number; chords?: boolean; word: string }
> = {
  chant: {
    steps: [4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7],
    range: 10,
    word: "cantabile",
  },
  arpege: {
    steps: [1, 4, 7, 4, 0, 4, 7, 9, 2, 5, 8, 5, 1, 4, 8, 7, 4, 7, 5, 3],
    range: 9,
    word: "leggiero",
  },
  accords: {
    steps: [3, 3, 2, 2, 4, 4, 5, 5, 6, 6, 5, 5],
    range: 7,
    chords: true,
    word: "espress.",
  },
  basse: {
    steps: [0, 3, 6, 3, 1, 4, 7, 4, 0, 4, 6, 4, 2, 5, 7, 5],
    range: 8,
    word: "andante",
  },
  stacc: {
    steps: [5, 6, 5, 4, 5, 6, 7, 6, 5, 4, 5, 6],
    range: 8,
    word: "agitato",
  },
  baroque: {
    steps: [5, 6, 7, 8, 7, 6, 5, 4, 5, 7, 9, 8, 7, 6, 5, 4],
    range: 9,
    word: "vivace",
  },
};

const SERIF_FONT =
  "'Palatino Linotype', Palatino, Georgia, 'DejaVu Serif', serif";

export function renderTile(
  options: Partial<MeasureTileOptions> = {},
): MeasureTileResult {
  const opts: MeasureTileOptions = { ...DEFAULT_OPTIONS, ...options };
  const rnd = mulberry32(opts.seed);
  const s = opts.space;
  const W = TILE_WIDTH;
  const H = TILE_HEIGHT;
  // Staff baseline centered with generous headroom for high ledger slurs, ornaments and
  // expression text so ink never clips against the 0..256 texture top edge.
  const bottomY = 148;
  const yForStep = (st: number) => bottomY - st * (s * 0.5);
  const layers = makeLayers();
  const ink = opts.ink;

  const barStarts = [4, 260, 516, 772];
  const barEnds = [260, 516, 772, 1028];

  for (const bx of barStarts) {
    lineEl(layers, "barlines", bx, bottomY - 4 * s, bx, bottomY, 0.16 * s, ink);
  }

  const clefX = barStarts[0] + 1.2 * s;
  const keyX0 = clefX + 3.7 * s;
  const nKeys = Math.min(opts.keyFlats > 0 ? opts.keyFlats : opts.keySharps, 3);
  const keyWidth = nKeys > 0 ? nKeys * 1.3 * s : 0;
  const tsX = keyX0 + keyWidth + 2.0 * s;

  {
    const clefName = opts.clef === "bass" ? "fClef" : "gClef";
    const clefY = opts.clef === "bass" ? bottomY - 3 * s : bottomY - s;
    const cb = BRAVURA[clefName].b;
    const tx = clefX - cb[0] * s;
    const ty = clefY;

    push(
      layers,
      "clefs",
      `<path d="${BRAVURA[clefName].d}" fill="${ink}" transform="translate(${f2(tx)} ${f2(ty)}) scale(${s})"/>`,
      {
        x0: tx + cb[0] * s,
        y0: ty + cb[1] * s,
        x1: tx + cb[2] * s,
        y1: ty + cb[3] * s,
      },
    );
  }

  const events: TileEvent[] = [];
  let cursorStep = CONTOURS[opts.motif].steps[0];
  const cfg = CONTOURS[opts.motif] ?? CONTOURS.chant;

  for (let b = 0; b < 4; b++) {
    const barL = barStarts[b];
    const barR = barEnds[b];
    const xEnd = barR - 2.4 * s;
    let xStart = barL + 4.4 * s;

    if (b === 0) {
      xStart = tsX + 2.6 * s;
    }

    const patIdx =
      b === 0
        ? BAR0_PATTERNS[Math.abs(opts.seed) % BAR0_PATTERNS.length]
        : (((opts.seed + b * 3 + Math.floor(rnd() * 6)) % RHYTHMS.length) +
            RHYTHMS.length) %
          RHYTHMS.length;
    const pat = RHYTHMS[patIdx];
    const ticks = pat.ticks.slice();

    const noteStartIdx = events.length;

    for (let i = 0; i < ticks.length; i++) {
      const dur = ticks[i];
      cursorStep += Math.round((rnd() - 0.5) * 2.2);
      const stepBase = Math.max(1, Math.min(cfg.range - 2, cursorStep));
      const makeRest =
        (opts.motif === "stacc" && b === 2 && i === 2) ||
        (opts.motif === "chant" && b === 3 && i === 0 && opts.seed % 2 === 0);
      let steps = [stepBase];

      if (
        !makeRest &&
        (cfg.chords ||
          (opts.motif === "chant" && i === ticks.length - 1 && b % 2 === 1))
      ) {
        const cRoot = Math.max(0, Math.min(9, stepBase - 1));
        steps = dur >= 32 ? [cRoot, cRoot + 2, cRoot + 4] : [cRoot, cRoot + 2];
      }

      events.push({
        bar: b,
        idx: i,
        x: 0,
        dur,
        isRest: makeRest,
        steps,
        dots: Math.abs(dur - 48) < 1.5 ? 1 : 0,
        group: -1,
        stemUp: true,
        acc: null,
        headTop: 0,
        headBottom: 0,
        yTip: 0,
        stemXLeft: 0,
      });
    }

    const barEvents = events.slice(noteStartIdx);

    pat.groups.forEach((g, gi) => {
      const gid = b * 20 + gi + 1;
      const members: TileEvent[] = [];

      for (let k = g[0]; k <= g[1]; k++) {
        const e = barEvents[k];

        if (e && !e.isRest) {
          members.push(e);
        }
      }

      if (members.length >= 2) {
        members.forEach((m) => {
          m.group = gid;
        });
      }
    });

    const sounding = barEvents.filter((e) => !e.isRest);

    if (sounding.length >= 3) {
      if ((b + opts.seed) % 2 === 0) {
        sounding[0].slurStart = true;
        sounding[
          Math.min(sounding.length - 1, Math.max(2, sounding.length - 2))
        ].slurEnd = true;
      }

      if (b === 3) {
        sounding[sounding.length - 1].fermata = true;
      }

      if (opts.motif === "baroque") {
        sounding[Math.min(2, sounding.length - 1)].ornament = "ornamentMordent";
      }

      if (opts.motif === "stacc") {
        for (let i = 1; i < sounding.length; i += 2) {
          sounding[i].ornament = "articStaccatoAbove";
        }
      }
    }

    const placeBar = (allowAcc: boolean): boolean => {
      for (const e of barEvents) {
        e.acc = null;

        if (!allowAcc) {
          continue;
        }

        if (
          !e.isRest &&
          e.steps.length === 1 &&
          b > 0 &&
          Math.abs(e.steps[0] * 5 + opts.seed + e.idx * 3) % 15 === 0
        ) {
          e.acc = e.steps[0] % 2 === 0 ? "sharp" : "flat";
        }
      }

      const n = barEvents.length;
      const minDist: number[] = [];

      for (let i = 0; i < n - 1; i++) {
        const a = barEvents[i];
        const b2 = barEvents[i + 1];
        let d = 2.45 * s;

        if (b2.acc) {
          d += 1.5 * s;
        }
        if (a.dots) {
          d += 0.65 * s;
        }

        minDist.push(d);
      }

      const span = Math.max(10, xEnd - xStart);
      const totalMin = minDist.reduce((a, c) => a + c, 0);

      if (totalMin > span - 0.2 * s) {
        return false;
      }

      const weights = barEvents.map((e) => Math.pow(Math.max(8, e.dur), 0.42));
      const sumW = weights.reduce((a, c) => a + c, 0);
      const xs: number[] = [];
      let cum = 0;

      for (let i = 0; i < n; i++) {
        xs.push(xStart + (cum / sumW) * span);
        cum += weights[i];
      }

      for (let pass = 0; pass < 150; pass++) {
        for (let i = 0; i < minDist.length; i++) {
          const gap = xs[i + 1] - xs[i];

          if (gap < minDist[i]) {
            const d = (minDist[i] - gap) / 2;
            xs[i] -= d;
            xs[i + 1] += d;
          }
        }

        xs[0] = Math.max(xStart, xs[0]);
        xs[n - 1] = Math.min(xEnd, xs[n - 1]);

        for (let i = 1; i < n; i++) {
          xs[i] = Math.max(xs[i], xs[i - 1] + minDist[i - 1]);
        }
        for (let i = n - 2; i >= 0; i--) {
          xs[i] = Math.min(xs[i], xs[i + 1] - minDist[i]);
        }
      }

      if (!xs.every((x) => x >= xStart - 0.01 && x <= xEnd + 0.01)) {
        return false;
      }

      barEvents.forEach((e, i) => {
        e.x = xs[i];
      });

      return true;
    };

    if (!placeBar(true) && !placeBar(false)) {
      const n = barEvents.length;

      for (let i = 0; i < n; i++) {
        barEvents[i].x =
          n === 1
            ? (xStart + xEnd) / 2
            : xStart + (xEnd - xStart) * (i / (n - 1));
      }
    }
  }

  const soundingAll = events.filter((e) => !e.isRest);
  const slurPlans: SlurPlan[] = [];

  for (let b = 0; b < 4; b++) {
    const inBar = soundingAll.filter((e) => e.bar === b);
    let open: TileEvent | null = null;

    for (const e of inBar) {
      if (e.slurStart && !open) {
        open = e;
      }
      if (e.slurEnd && open && open !== e) {
        const openRef: TileEvent = open;

        slurPlans.push({
          open: openRef,
          close: e,
          members: inBar.filter((n) => n.x >= openRef.x - 1 && n.x <= e.x + 1),
          dir: 1,
        });
        open = null;
      }
    }
  }

  const groups = new Map<string, TileEvent[]>();

  for (const e of events) {
    if (e.isRest) {
      continue;
    }

    const key = e.group >= 0 ? `g${e.group}` : `s${e.bar}_${e.idx}`;

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key)?.push(e);
  }

  for (const members of groups.values()) {
    const meanStep =
      members.reduce(
        (a, e) => a + e.steps.reduce((x, y) => x + y, 0) / e.steps.length,
        0,
      ) / members.length;

    members.forEach((e) => {
      e.stemUp = meanStep <= 4;
    });
  }

  for (const plan of slurPlans) {
    const upCount = plan.members.filter((n) => n.stemUp).length;

    plan.dir = upCount >= plan.members.length / 2 ? 1 : -1;
    const stemUpForSlur = plan.dir === 1;

    for (const m of plan.members) {
      m.stemUp = stemUpForSlur;
    }

    const touchedGroups = new Set(
      plan.members.map((m) => m.group).filter((g) => g >= 0),
    );

    for (const e of events) {
      if (e.group >= 0 && touchedGroups.has(e.group)) {
        e.stemUp = stemUpForSlur;
      }
    }
  }

  const stemW = 0.12 * s;

  for (const e of events) {
    if (e.isRest) {
      const bxx = glyphBoxEl(
        layers,
        "noteheads",
        e.dur >= 28 ? "restQuarter" : "rest8th",
        e.x,
        yForStep(4),
        s,
        "center",
        ink,
      );
      e.headTop = bxx.y0;
      e.headBottom = bxx.y1;
      continue;
    }

    const ys = e.steps.map(yForStep);
    e.headTop = Math.min(...ys) - 0.5 * s;
    e.headBottom = Math.max(...ys) + 0.5 * s;

    for (const st of e.steps) {
      noteheadEl(
        layers,
        e.x,
        yForStep(st),
        e.dur >= 64 ? "half" : "black",
        s,
        ink,
      );

      if (st <= -2) {
        for (let l = -2; l >= st; l -= 2) {
          lineEl(
            layers,
            "ledgers",
            e.x - 1.05 * s,
            yForStep(l),
            e.x + 1.05 * s,
            yForStep(l),
            0.14 * s,
            ink,
          );
        }
      } else if (st >= 10) {
        for (let l = 10; l <= st; l += 2) {
          lineEl(
            layers,
            "ledgers",
            e.x - 1.05 * s,
            yForStep(l),
            e.x + 1.05 * s,
            yForStep(l),
            0.14 * s,
            ink,
          );
        }
      }
    }

    if (e.dots) {
      const baseY =
        Math.round(e.steps[0]) % 2 === 0
          ? yForStep(e.steps[0]) - 0.5 * s
          : yForStep(e.steps[0]);
      circleEl(layers, "dots", e.x + 1.08 * s, baseY, 0.19 * s, ink);
    }

    if (e.acc) {
      glyphBoxEl(
        layers,
        "accidentals",
        e.acc === "sharp" ? "accidentalSharp" : "accidentalFlat",
        e.x - 1.55 * s,
        yForStep(e.steps[0]),
        s,
        "center",
        ink,
      );
    }
  }

  if (nKeys > 0) {
    if (opts.keyFlats > 0) {
      const flatPos = opts.clef === "bass" ? [4, 7, 2, 5, 1] : [4, 1, 5, 2, 6];

      for (let k = 0; k < nKeys; k++) {
        glyphBoxEl(
          layers,
          "accidentals",
          "accidentalFlat",
          keyX0 + k * 1.3 * s,
          yForStep(flatPos[k]),
          s,
          "center",
          ink,
        );
      }
    } else {
      const sharpPos = opts.clef === "bass" ? [6, 3, 7, 4, 1] : [8, 5, 9, 6, 3];

      for (let k = 0; k < nKeys; k++) {
        glyphBoxEl(
          layers,
          "accidentals",
          "accidentalSharp",
          keyX0 + k * 1.3 * s,
          yForStep(sharpPos[k]),
          s,
          "center",
          ink,
        );
      }
    }
  }

  const tsSize = 2.45 * s;

  for (const [num, cy] of [
    ["4", yForStep(6)],
    ["4", yForStep(2)],
  ] as const) {
    push(
      layers,
      "clefs",
      `<text x="${f2(tsX)}" y="${f2(cy + 0.36 * s)}" text-anchor="middle" font-family="${SERIF_FONT}" font-weight="700" font-size="${f2(tsSize)}" fill="${ink}">${num}</text>`,
      {
        x0: tsX - 0.85 * s,
        y0: cy - 0.85 * s,
        x1: tsX + 0.85 * s,
        y1: cy + 0.95 * s,
      },
    );
  }

  for (const members of groups.values()) {
    const stemUp = members[0].stemUp;
    const dirY = stemUp ? -1 : 1;

    if (members.length > 1) {
      const first = members[0];
      const last = members[members.length - 1];
      let yTip1 = (stemUp ? first.headTop : first.headBottom) + dirY * 3.45 * s;
      let yTipN = (stemUp ? last.headTop : last.headBottom) + dirY * 3.45 * s;
      const spanX = Math.max(1, Math.abs(last.x - first.x));
      const maxDelta = 0.22 * spanX;
      const clamp = (v: number) => Math.max(-maxDelta, Math.min(maxDelta, v));

      for (let iter = 0; iter < 12; iter++) {
        for (const m of members) {
          const t = (m.x - first.x) / spanX;
          const yAt = yTip1 + t * (yTipN - yTip1);
          const minY = (stemUp ? m.headTop : m.headBottom) + dirY * 2.8 * s;

          if (stemUp && yAt > minY) {
            yTip1 -= yAt - minY;
            yTipN -= yAt - minY;
          } else if (!stemUp && yAt < minY) {
            yTip1 += minY - yAt;
            yTipN += minY - yAt;
          }
        }

        yTipN = yTip1 + clamp(yTipN - yTip1);
      }

      const yTipAt = (x: number) =>
        yTip1 + ((x - first.x) / spanX) * (yTipN - yTip1);

      for (const e of members) {
        e.yTip = yTipAt(e.x);
        e.stemXLeft = stemUp ? e.x + 0.5 * s - stemW : e.x - 0.5 * s;
        const headEdge = e.stemUp ? e.headTop : e.headBottom;

        rectEl(
          layers,
          "stems",
          e.stemXLeft,
          Math.min(e.yTip, headEdge),
          stemW,
          Math.abs(e.yTip - headEdge) + 0.4,
          ink,
        );
      }

      const sxL = first.stemXLeft;
      const sxR = last.stemXLeft + stemW;
      const byL = yTipAt(sxL);
      const byR = yTipAt(sxR);
      const beamT = 0.44 * s;

      polyEl(
        layers,
        "beams",
        [
          [sxL, byL],
          [sxR, byR],
          [sxR, byR + dirY * beamT],
          [sxL, byL + dirY * beamT],
        ],
        ink,
      );
    } else {
      const e = members[0];
      const yStart = stemUp ? e.headTop : e.headBottom;

      e.yTip = yStart + dirY * 3.9 * s;
      e.stemXLeft = stemUp ? e.x + 0.5 * s - stemW : e.x - 0.5 * s;
      rectEl(
        layers,
        "stems",
        e.stemXLeft,
        Math.min(e.yTip, yStart),
        stemW,
        Math.abs(e.yTip - yStart) + 0.4,
        ink,
      );

      if (e.dur <= 16.5) {
        const glyph = stemUp ? BRAVURA.flag8thUp : BRAVURA.flag8thDown;
        const b = glyph.b;
        const tx = e.stemXLeft;
        const ty = e.yTip;

        push(
          layers,
          "flags",
          `<path d="${glyph.d}" fill="${ink}" transform="translate(${f2(tx)} ${f2(ty)}) scale(${s})"/>`,
          {
            x0: tx + b[0] * s,
            y0: ty + b[1] * s,
            x1: tx + b[2] * s,
            y1: ty + b[3] * s,
          },
        );
      }
    }
  }

  for (const plan of slurPlans) {
    const dir = plan.dir;
    const obs: Box[] = plan.members.map((n) => ({
      x0: n.x - 0.62 * s,
      x1: n.x + 0.62 * s,
      y0: n.headTop,
      y1: n.headBottom,
    }));

    for (const dbox of layers.dots.boxes) {
      if (dbox.x0 >= plan.open.x - 2 * s && dbox.x1 <= plan.close.x + 2 * s) {
        obs.push(dbox);
      }
    }

    const sx1 = plan.open.x;
    const sy1 =
      (dir === -1 ? plan.open.headTop : plan.open.headBottom) + dir * 0.6 * s;
    const sx2 = plan.close.x;
    const sy2 =
      (dir === -1 ? plan.close.headTop : plan.close.headBottom) + dir * 0.6 * s;
    const cy = solveSlurCY(sx1, sy1, sx2, sy2, dir, s, obs);

    slurEl(layers, sx1, sy1, (sx1 + sx2) / 2, cy, sx2, sy2, s, ink);
  }

  for (const e of soundingAll) {
    const hasOrn = e.ornament || e.fermata;

    if (!hasOrn) {
      continue;
    }

    const nearX0 = e.x - 2.3 * s;
    const nearX1 = e.x + 2.3 * s;
    let sysTop = e.headTop;

    for (const b of [
      ...layers.stems.boxes,
      ...layers.beams.boxes,
      ...layers.flags.boxes,
      ...layers.slurs.boxes,
    ]) {
      if (b.x1 >= nearX0 && b.x0 <= nearX1 && b.y0 < e.headBottom) {
        sysTop = Math.min(sysTop, b.y0);
      }
    }

    const mapO: BravuraGlyphName = e.fermata
      ? "fermataAbove"
      : (e.ornament ?? "ornamentMordent");

    glyphBoxEl(
      layers,
      "ornaments",
      mapO,
      e.x,
      sysTop - 1.05 * s,
      s * 0.95,
      "bottom",
      ink,
    );
  }

  for (let k = 0; k < 5; k++) {
    const y = bottomY - k * s;
    lineEl(layers, "staff", 0, y, W, y, 0.135 * s, ink);
  }

  let topInkY = bottomY - 4 * s;

  for (const layer of [
    "slurs",
    "ornaments",
    "stems",
    "beams",
    "flags",
    "noteheads",
    "clefs",
  ] as const) {
    for (const b of layers[layer].boxes) {
      topInkY = Math.min(topInkY, b.y0);
    }
  }

  const fontSize = 1.38 * s;
  const yTextBase = topInkY - 0.95 * s;
  const textX = barStarts[0] + 2.2 * s;
  const word = cfg.word;

  push(
    layers,
    "text",
    `<text x="${f2(textX)}" y="${f2(yTextBase)}" font-family="${SERIF_FONT}" font-style="italic" font-size="${f2(fontSize)}" fill="${ink}" opacity="0.88">${word}</text>`,
    {
      x0: textX - 0.2 * s,
      y0: yTextBase - fontSize,
      x1: textX + word.length * fontSize * 0.58,
      y1: yTextBase + fontSize * 0.3,
    },
  );

  let totalBox: Box | null = null;
  let layersMarkup = "";

  for (const name of MEASURE_LAYERS) {
    for (const b of layers[name].boxes) {
      totalBox = unionBox(totalBox, b);
    }

    if (layers[name].svg.length > 0) {
      layersMarkup += `<g data-layer="${name}">${layers[name].svg.join("")}</g>`;
    }
  }

  const inkBounds = totalBox ?? { x0: 0, y0: 0, x1: W, y1: H };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g>${layersMarkup}</g></svg>`;

  return {
    width: W,
    height: H,
    viewBox: [0, 0, W, H],
    inkBounds,
    svg,
    svgUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    elementBoxes: Object.fromEntries(
      MEASURE_LAYERS.map((key) => [key, layers[key].boxes]),
    ) as Record<MeasureLayer, Box[]>,
  };
}
