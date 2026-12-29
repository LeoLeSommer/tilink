import { BRAVURA, type BravuraGlyphName } from "./glyphs";

// Discreet, curved, animated musical motifs for Nocturne card and profile decorations.
// Short curved staff phrases (quadratic/cubic Bezier), tilted noteheads, tiny Bravura
// clefs (SIL OFL 1.1), beamed pairs, slur accents and dots, gently floating via CSS
// transform classes (theme-nocturne-card-float / theme-nocturne-card-drift).
// Pure, deterministic, DOM-free.

type Pt = { x: number; y: number };

type QuadCurve = { type: "q"; p0: Pt; c: Pt; p1: Pt };
type CubicCurve = { type: "c"; p0: Pt; c1: Pt; c2: Pt; p1: Pt };
type Curve = QuadCurve | CubicCurve;

type PhraseCfg = {
  notes?: number[];
  clef?: "treble" | "bass" | "gClef" | "fClef";
  clefT?: number;
  clefScale?: number;
  beamed?: [number, number] | null;
  slur?: [number, number, number, number] | null;
  dots?: [number, number, number?][];
  noteSize?: number;
  stemLen?: number;
  strokeW?: number;
  nLines?: number;
};

const f2 = (v: number): number => Math.round(v * 100) / 100;
const clamp = (v: number, a: number, b: number): number =>
  Math.max(a, Math.min(b, v));

function quadPt(
  p0: Pt,
  c: Pt,
  p1: Pt,
  t: number,
): Pt & { dx: number; dy: number } {
  const mt = 1 - t;

  return {
    x: mt * mt * p0.x + 2 * mt * t * c.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * c.y + t * t * p1.y,
    dx: 2 * mt * (c.x - p0.x) + 2 * t * (p1.x - c.x),
    dy: 2 * mt * (c.y - p0.y) + 2 * t * (p1.y - c.y),
  };
}

function cubicPt(
  p0: Pt,
  c1: Pt,
  c2: Pt,
  p1: Pt,
  t: number,
): Pt & { dx: number; dy: number } {
  const mt = 1 - t;
  const b0 = mt * mt * mt;
  const b1 = 3 * mt * mt * t;
  const b2 = 3 * mt * t * t;
  const b3 = t * t * t;

  return {
    x: b0 * p0.x + b1 * c1.x + b2 * c2.x + b3 * p1.x,
    y: b0 * p0.y + b1 * c1.y + b2 * c2.y + b3 * p1.y,
    dx:
      3 * mt * mt * (c1.x - p0.x) +
      6 * mt * t * (c2.x - c1.x) +
      3 * t * t * (p1.x - c2.x),
    dy:
      3 * mt * mt * (c1.y - p0.y) +
      6 * mt * t * (c2.y - c1.y) +
      3 * t * t * (p1.y - c2.y),
  };
}

function curveAt(curve: Curve, t: number) {
  return curve.type === "q"
    ? quadPt(curve.p0, curve.c, curve.p1, t)
    : cubicPt(curve.p0, curve.c1, curve.c2, curve.p1, t);
}

function chordNormal(curve: Curve): { nx: number; ny: number } {
  const a = curve.p0;
  const b = curve.p1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;

  return { nx: -dy / len, ny: dx / len };
}

function offsetCurve(curve: Curve, dist: number): Curve {
  const { nx, ny } = chordNormal(curve);
  const ox = nx * dist;
  const oy = ny * dist;

  if (curve.type === "q") {
    return {
      type: "q",
      p0: { x: curve.p0.x + ox, y: curve.p0.y + oy },
      c: { x: curve.c.x + ox, y: curve.c.y + oy },
      p1: { x: curve.p1.x + ox, y: curve.p1.y + oy },
    };
  }

  return {
    type: "c",
    p0: { x: curve.p0.x + ox, y: curve.p0.y + oy },
    c1: { x: curve.c1.x + ox, y: curve.c1.y + oy },
    c2: { x: curve.c2.x + ox, y: curve.c2.y + oy },
    p1: { x: curve.p1.x + ox, y: curve.p1.y + oy },
  };
}

function curvePath(curve: Curve): string {
  if (curve.type === "q") {
    return `M${f2(curve.p0.x)} ${f2(curve.p0.y)} Q${f2(curve.c.x)} ${f2(curve.c.y)} ${f2(curve.p1.x)} ${f2(curve.p1.y)}`;
  }

  return `M${f2(curve.p0.x)} ${f2(curve.p0.y)} C${f2(curve.c1.x)} ${f2(curve.c1.y)} ${f2(curve.c2.x)} ${f2(curve.c2.y)} ${f2(curve.p1.x)} ${f2(curve.p1.y)}`;
}

function staffSvg(
  curve: Curve,
  spacing: number,
  strokeW: number,
  nLines: number,
): string {
  let out = "";
  const half = (nLines - 1) / 2;

  for (let i = 0; i < nLines; i++) {
    const off = (i - half) * spacing;
    const c = offsetCurve(curve, off);

    out += `<path d="${curvePath(c)}" fill="none" stroke="currentColor" stroke-width="${f2(strokeW)}" stroke-linecap="round"/>`;
  }

  return out;
}

function noteSvg(
  pt: Pt & { dx: number; dy: number },
  size: number,
  stemUp: boolean,
  stemLen: number,
): string {
  const ang = (Math.atan2(pt.dy, pt.dx) * 180) / Math.PI;
  const rx = size;
  const ry = size * 0.76;
  const sx = stemUp ? rx * 0.86 : -rx * 0.86;
  const sy = stemUp ? -stemLen : 0;

  return `<g transform="translate(${f2(pt.x)} ${f2(pt.y)}) rotate(${f2(ang)})"><ellipse rx="${f2(rx)}" ry="${f2(ry)}" transform="rotate(-20)" fill="currentColor"/><rect x="${f2(sx - 0.42)}" y="${f2(sy)}" width="0.82" height="${f2(stemLen)}" fill="currentColor"/></g>`;
}

function beamPairSvg(
  pA: Pt & { dx: number; dy: number },
  pB: Pt & { dx: number; dy: number },
  size: number,
  stemLen: number,
): string {
  const a = noteSvg(pA, size, true, stemLen);
  const b = noteSvg(pB, size, true, stemLen);
  const angA = Math.atan2(pA.dy, pA.dx);
  const angB = Math.atan2(pB.dy, pB.dx);
  const tipA = {
    x: pA.x + Math.cos(angA) * (size * 0.86) - Math.sin(angA) * -stemLen,
    y: pA.y + Math.sin(angA) * (size * 0.86) + Math.cos(angA) * -stemLen,
  };
  const tipB = {
    x: pB.x + Math.cos(angB) * (size * 0.86) - Math.sin(angB) * -stemLen,
    y: pB.y + Math.sin(angB) * (size * 0.86) + Math.cos(angB) * -stemLen,
  };
  const bt = 1.15;
  const beam = `<polygon points="${f2(tipA.x - 0.4)},${f2(tipA.y - 0.2)} ${f2(tipB.x - 0.4)},${f2(tipB.y - 0.2)} ${f2(tipB.x - 0.4)},${f2(tipB.y + bt)} ${f2(tipA.x - 0.4)},${f2(tipA.y + bt)}" fill="currentColor"/>`;

  return a + b + beam;
}

function resolveClefName(
  clef: NonNullable<PhraseCfg["clef"]>,
): BravuraGlyphName {
  if (clef === "treble" || clef === "gClef") {
    return "gClef";
  }

  return "fClef";
}

function clefSvg(
  clef: NonNullable<PhraseCfg["clef"]>,
  pt: Pt & { dx: number; dy: number },
  st: number,
): string {
  const name = resolveClefName(clef);
  const glyph = BRAVURA[name];
  const ang = (Math.atan2(pt.dy, pt.dx) * 180) / Math.PI;
  const rot = clamp(ang, -14, 14);
  const yOrigin = pt.y + (name === "fClef" ? -st : st);

  return `<g transform="translate(${f2(pt.x)} ${f2(yOrigin)}) rotate(${f2(rot)}) scale(${f2(st)})"><path d="${glyph.d}" fill="currentColor"/></g>`;
}

function dotSvg(x: number, y: number, r: number): string {
  return `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="currentColor"/>`;
}

function slurSvg(
  curve: Curve,
  tA: number,
  tB: number,
  offset: number,
  bulge: number,
): string {
  const a = curveAt(curve, tA);
  const b = curveAt(curve, tB);
  const m = curveAt(curve, (tA + tB) / 2);
  const { nx, ny } = chordNormal(curve);
  const ax = a.x + nx * offset;
  const ay = a.y + ny * offset;
  const bx = b.x + nx * offset;
  const by = b.y + ny * offset;
  const cx = m.x + nx * (offset + bulge);
  const cy = m.y + ny * (offset + bulge);

  return `<path d="M${f2(ax)} ${f2(ay)} Q${f2(cx)} ${f2(cy)} ${f2(bx)} ${f2(by)}" fill="none" stroke="currentColor" stroke-width="0.72" stroke-linecap="round"/>`;
}

function floatOpen(dur: number, delay: number): string {
  return `<g class="theme-nocturne-anim theme-nocturne-card-float" style="animation-duration:${f2(dur)}s;animation-delay:${f2(delay)}s">`;
}

function driftOpen(
  dx: number,
  dy: number,
  dr: number,
  dur: number,
  delay: number,
): string {
  return `<g class="theme-nocturne-anim theme-nocturne-card-drift" style="--dx:${f2(dx)}px;--dy:${f2(dy)}px;--dr:${f2(dr)}deg;animation-duration:${f2(dur)}s;animation-delay:${f2(delay)}s">`;
}

function phraseInner(curve: Curve, cfg: PhraseCfg, st: number): string {
  let out = staffSvg(
    curve,
    st,
    cfg.strokeW || Math.max(0.85, st * 0.24),
    cfg.nLines || 5,
  );
  const notes = cfg.notes || [];
  const size = cfg.noteSize || Math.max(2.0, st * 0.68);
  const stemLen = cfg.stemLen || Math.max(5.5, st * 2.25);

  if (cfg.clef && cfg.clefT !== undefined) {
    out += clefSvg(
      cfg.clef,
      curveAt(curve, cfg.clefT),
      cfg.clefScale || st * 0.98,
    );
  }

  if (cfg.beamed && cfg.beamed.length === 2) {
    const pa = curveAt(curve, notes[cfg.beamed[0]]);
    const pb = curveAt(curve, notes[cfg.beamed[1]]);

    out += beamPairSvg(pa, pb, size, stemLen);

    for (let k = 0; k < notes.length; k++) {
      if (k !== cfg.beamed[0] && k !== cfg.beamed[1]) {
        out += noteSvg(curveAt(curve, notes[k]), size, true, stemLen);
      }
    }
  } else {
    for (const t of notes) {
      out += noteSvg(curveAt(curve, t), size, true, stemLen);
    }
  }

  if (cfg.slur) {
    out += slurSvg(
      curve,
      cfg.slur[0],
      cfg.slur[1],
      cfg.slur[2] || 0,
      cfg.slur[3] || 3.2,
    );
  }

  for (const d of cfg.dots || []) {
    const p = curveAt(curve, d[0]);
    out += dotSvg(p.x, p.y + (d[1] || 0), d[2] || 1.15);
  }

  return out;
}

function variantCfg(variant: number, st: number): PhraseCfg {
  const base: PhraseCfg = {
    noteSize: clamp(st * 0.78, 2.05, 2.5),
    stemLen: clamp(st * 2.2, 5.0, 7.6),
    slur: null,
  };

  switch (variant % 6) {
    case 0:
      return {
        ...base,
        clef: "gClef",
        clefT: 0.1,
        notes: [0.34, 0.48, 0.62, 0.79],
        beamed: [1, 2],
        slur: [0.3, 0.84, -st * 1.9, st * 0.75],
        dots: [[0.94, st * 1.1, 1.0]],
      };
    case 1:
      return {
        ...base,
        clef: "fClef",
        clefT: 0.1,
        notes: [0.36, 0.5, 0.66, 0.84],
        beamed: [2, 3],
        dots: [],
      };
    case 2:
      return {
        ...base,
        notes: [0.3, 0.46, 0.62],
        dots: [
          [0.76, st * 1.15, 1.05],
          [0.86, st * 0.35, 0.85],
        ],
      };
    case 3:
      return {
        ...base,
        clef: "gClef",
        clefT: 0.09,
        notes: [0.32, 0.74],
        dots: [
          [0.53, st * 0.9, 1.1],
          [0.58, st * 1.7, 0.85],
        ],
      };
    case 4:
      return {
        ...base,
        clef: "fClef",
        clefT: 0.1,
        notes: [0.38, 0.58, 0.82],
        beamed: [1, 2],
        slur: [0.34, 0.86, -st * 1.8, st * 0.7],
        dots: [[0.94, st * 1.05, 0.95]],
      };
    default:
      return {
        ...base,
        notes: [0.28, 0.46, 0.68, 0.84],
        beamed: [2, 3],
        slur: [0.25, 0.9, st * 1.6, -st * 0.55],
        dots: [],
      };
  }
}

function makeCurve(
  kind: "arcUp" | "arcDown" | "sWave",
  p0: Pt,
  p1: Pt,
  amp: number,
): Curve {
  const mx = (p0.x + p1.x) / 2;
  const my = (p0.y + p1.y) / 2;

  if (kind === "arcUp") {
    return { type: "q", p0, c: { x: mx, y: my - amp * 2 }, p1 };
  }

  if (kind === "arcDown") {
    return { type: "q", p0, c: { x: mx, y: my + amp * 1.9 }, p1 };
  }

  return {
    type: "c",
    p0,
    c1: { x: p0.x + (p1.x - p0.x) * 0.34, y: p0.y - amp * 1.7 },
    c2: { x: p0.x + (p1.x - p0.x) * 0.68, y: p0.y + amp * 1.7 },
    p1,
  };
}

function trimCfgForSwash(cfg: PhraseCfg, st: number): PhraseCfg {
  const notes = (cfg.notes ?? []).slice(0, 3);
  const beamed =
    cfg.beamed && cfg.beamed[0] < notes.length && cfg.beamed[1] < notes.length
      ? cfg.beamed
      : null;
  const slur: PhraseCfg["slur"] = cfg.slur
    ? [0.24, 0.84, -st * 1.75, st * 0.65]
    : null;

  return { ...cfg, notes, beamed, slur };
}

// Square card middle-band phrase (kept for pure generator parity and tests only;
// production CardDecoration renders cornerSwash bottom-right instead).
export function squareCard(w: number, h: number, variant: number): string {
  const idx = ((variant % 6) + 6) % 6;
  const st = clamp(h * 0.019, 2.45, 3.1);
  const cy = h * 0.452;
  const x0 = w * 0.12;
  const x1 = w * 0.88;
  const p0 = { x: x0, y: cy + (idx % 2 === 0 ? 1.8 : 0.4) };
  const p1 = { x: x1, y: cy + (idx % 3 === 1 ? 2.2 : -0.8) };
  const amp = st * 1.18;
  const kind =
    idx === 1 || idx === 4 ? "sWave" : idx === 2 ? "arcDown" : "arcUp";
  const curve = makeCurve(kind, p0, p1, amp);
  const cfg = trimCfgForSwash(variantCfg(idx, st), st);
  const inner = phraseInner(curve, cfg, st);
  const dur = 8.2 + (idx % 3) * 1.1;
  const delay = -1.4 * (idx + 1);

  return (
    `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" aria-hidden="true">` +
    floatOpen(dur, delay) +
    driftOpen(1.6 + (idx % 2), 1.0, 0.8, 11.5 - (idx % 3), -2.2) +
    inner +
    `</g></g></svg>`
  );
}

export function isCompactCard(w: number, h: number): boolean {
  return Math.min(w, h) < 140;
}

// Production card swash: compact curved phrase tucked bottom-right, clear of the
// inner filet (x1 = w - 16, y1 = h - 13, ink >= 3px inside the filet).
export function cornerSwash(
  w: number,
  h: number,
  variant: number,
  compactZone: boolean = isCompactCard(w, h),
): string {
  const idx = ((variant % 6) + 6) % 6;
  const swW = compactZone ? Math.min(104, w * 0.34) : Math.min(150, w * 0.46);
  const swH = compactZone ? 29 : 35;
  const bx1 = w - 16;
  const bx0 = bx1 - swW;
  const by1 = h - 13;
  const by0 = by1 - swH;
  const st = compactZone ? 2.55 : clamp(h * 0.0188, 2.7, 3.05);
  const p0 = { x: bx0, y: by1 - swH * 0.28 };
  const p1 = { x: bx1, y: by0 + swH * 0.4 };
  const amp = swH * 0.3;
  const kind: "arcUp" | "sWave" = compactZone
    ? "arcUp"
    : idx % 2 === 0
      ? "sWave"
      : "arcUp";
  const curve = makeCurve(kind, p0, p1, amp);
  const cfg = trimCfgForSwash(variantCfg(idx, st), st);
  const inner = phraseInner(curve, cfg, st);
  const dur = 8.6 + (idx % 4) * 1.25;
  const delay = -1.9 * (idx + 1.3);

  return (
    `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" aria-hidden="true">` +
    floatOpen(dur, delay) +
    driftOpen(1.8, 1.2, 0.9, 10.5 - (idx % 2) * 1.4, -3.1) +
    inner +
    `</g></g></svg>`
  );
}

export function profileWingInner(w: number, h: number): string {
  const swW = Math.min(156, w * 0.46);
  const swH = 34;
  const bx0 = 17;
  const bx1 = bx0 + swW;
  const by1 = h - 18;
  const by0 = by1 - swH;
  const st = 2.7;
  const p0 = { x: bx0, y: by0 + swH * 0.5 };
  const p1 = { x: bx1, y: by1 - swH * 0.14 };
  const curve = makeCurve("arcUp", p0, p1, 6.5);
  const cfg: PhraseCfg = {
    ...variantCfg(0, st),
    notes: [0.3, 0.5, 0.72],
    beamed: [1, 2],
    slur: [0.26, 0.82, -st * 1.8, st * 0.68],
    dots: [[0.9, st * 1.05, 0.95]],
  };

  return phraseInner(curve, cfg, st);
}

export function profileWing(w: number, h: number): string {
  return (
    `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" aria-hidden="true">` +
    floatOpen(10.4, -2.6) +
    driftOpen(1.6, 1.0, 0.8, 12.6, -4.2) +
    profileWingInner(w, h) +
    `</g></g></svg>`
  );
}

export type CardSwirlKind = "square" | "wide" | "music";

export function cardSvg(
  kind: CardSwirlKind,
  w: number,
  h: number,
  variant: number,
): string {
  if (kind === "square") {
    return squareCard(w, h, variant);
  }

  if (kind === "music") {
    return "";
  }

  return cornerSwash(w, h, variant, false);
}

export type CurvedStaffMotifOptions = {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  space: number;
  color: string;
  clef: "treble" | "bass" | "none";
  noteCount: number;
  seed: number;
  showSlur: boolean;
  showClef?: boolean;
  contour?: number[] | null;
};

// Curved engraving phrase used by the profile corner sprays and static preview.
export function curvedStaffMotif(options: ProfileSprayInput): string {
  const o: CurvedStaffMotifOptions = {
    space: 8,
    color: "currentColor",
    clef: "treble",
    noteCount: 9,
    seed: 3,
    showSlur: true,
    showClef: true,
    contour: null,
    ...options,
  };
  const s = o.space;
  const p0: Pt = { x: o.x0, y: o.y0 };
  const ctrl: Pt = { x: o.cx, y: o.cy };
  const p1: Pt = { x: o.x1, y: o.y1 };
  const bAt = (t: number): Pt => ({
    x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * ctrl.x + t * t * p1.x,
    y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * ctrl.y + t * t * p1.y,
  });
  const tangent = (t: number): Pt => ({
    x: 2 * (1 - t) * (ctrl.x - p0.x) + 2 * t * (p1.x - ctrl.x),
    y: 2 * (1 - t) * (ctrl.y - p0.y) + 2 * t * (p1.y - ctrl.y),
  });
  const upNormal = (t: number): Pt => {
    const d = tangent(t);
    const len = Math.hypot(d.x, d.y) || 1;

    return { x: d.y / len, y: -d.x / len };
  };

  const parts: string[] = [];

  for (let k = 0; k < 5; k++) {
    const d = (k - 2) * s;
    const pts: string[] = [];

    for (let i = 0; i <= 36; i++) {
      const t = i / 36;
      const p = bAt(t);
      const n = upNormal(t);

      pts.push(`${f2(p.x + n.x * d)},${f2(p.y + n.y * d)}`);
    }

    parts.push(
      `<path d="M${pts.join(" L")}" fill="none" stroke="${o.color}" stroke-width="${f2(Math.max(0.8, 0.19 * s))}"/>`,
    );
  }

  const showClef = o.showClef !== false && o.clef !== "none";

  if (showClef) {
    const tClef = 0.025;
    const pC = bAt(tClef);
    const d = tangent(tClef);
    const degC = clamp((Math.atan2(d.y, d.x) * 180) / Math.PI, -20, 20);
    const glyph = o.clef === "bass" ? BRAVURA.fClef : BRAVURA.gClef;

    parts.push(
      `<g transform="translate(${f2(pC.x)},${f2(pC.y)}) rotate(${f2(degC)})"><path d="${glyph.d}" fill="${o.color}" transform="translate(0,${f2(-s)}) scale(${s})"/></g>`,
    );
  }

  const contour = o.contour || [
    1, 2, 4, 5, 6, 5, 4, 3, 4, 6, 7, 5, 3, 2, 3, 5, 6, 4,
  ];
  const startT = showClef ? 0.18 : 0.03;
  const endT = 0.96;
  const stW = 0.12 * s;
  const headRx = 0.59 * s;
  const nh = BRAVURA.noteheadBlack;
  const nhTx = -(nh.b[0] + nh.b[2]) * 0.5 * s;
  const nhTy = -(nh.b[1] + nh.b[3]) * 0.5 * s;

  for (let i = 0; i < o.noteCount; i++) {
    const t = startT + ((endT - startT) * i) / Math.max(1, o.noteCount - 1);
    const p = bAt(t);
    const n = upNormal(t);
    const d = tangent(t);
    const deg = (Math.atan2(d.y, d.x) * 180) / Math.PI;
    const step = contour[(i + o.seed) % contour.length];
    const off = (step - 2) * (s / 2);
    const nx = p.x + n.x * off;
    const ny = p.y + n.y * off;
    const up = step <= 3;
    const sxL = up ? headRx - stW : -headRx;
    const fname = up ? "flag8thUp" : "flag8thDown";
    const fb = BRAVURA[fname].b;
    const fty = up
      ? -3.2 * s - 0.02 * s - fb[1] * s
      : 3.2 * s + 0.02 * s - fb[3] * s;

    parts.push(
      `<g transform="translate(${f2(nx)},${f2(ny)}) rotate(${f2(deg)})">` +
        `<path d="${nh.d}" fill="${o.color}" transform="translate(${f2(nhTx)},${f2(nhTy)}) scale(${s})"/>` +
        `<rect x="${f2(sxL)}" y="${f2(up ? -3.2 * s : 0)}" width="${f2(stW)}" height="${f2(3.2 * s)}" fill="${o.color}"/>` +
        `<path d="${BRAVURA[fname].d}" fill="${o.color}" transform="translate(${f2(sxL - fb[0] * s)},${f2(fty)}) scale(${s})"/>` +
        `</g>`,
    );
  }

  if (o.showSlur && o.noteCount >= 3) {
    const offS = -3.2 * s;
    const tA = startT + 0.01;
    const tB = endT - 0.02;
    const pA = bAt(tA);
    const pB = bAt(tB);
    const nA = upNormal(tA);
    const nB = upNormal(tB);
    const nM = upNormal(0.5);
    const x1 = pA.x + nA.x * offS;
    const y1 = pA.y + nA.y * offS;
    const x2 = pB.x + nB.x * offS;
    const y2 = pB.y + nB.y * offS;
    const cxp = ctrl.x + nM.x * offS * 2.0;
    const cyp = ctrl.y + nM.y * offS * 2.0;

    parts.push(
      `<path data-slur="1" d="${slurRibbonPath(x1, y1, cxp, cyp, x2, y2, 0.09 * s, 0.2 * s)}" fill="${o.color}"/>`,
    );
  }

  return `<g>${parts.join("")}</g>`;
}

function slurRibbonPath(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  endT: number,
  midT: number,
): string {
  const n = 30;
  const outer: string[] = [];
  const inner: string[] = [];

  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const mt = 1 - t;
    const x = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
    const y = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
    const dx = 2 * mt * (cx - x1) + 2 * t * (x2 - cx);
    const dy = 2 * mt * (cy - y1) + 2 * t * (y2 - cy);
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const w = endT + (midT - endT) * Math.pow(Math.sin(Math.PI * t), 0.75);

    outer.push(`${f2(x + (nx * w) / 2)},${f2(y + (ny * w) / 2)}`);
    inner.unshift(`${f2(x - (nx * w) / 2)},${f2(y - (ny * w) / 2)}`);
  }

  return `M${outer.join(" L")} L${inner.join(" L")} Z`;
}

export type ProfileSprayInput = Partial<CurvedStaffMotifOptions> &
  Pick<CurvedStaffMotifOptions, "x0" | "y0" | "cx" | "cy" | "x1" | "y1">;

export type ProfileSprayOptions = ProfileSprayInput;

export const PROFILE_SPRAY_GEOMETRY: Record<
  "left" | "right",
  ProfileSprayOptions
> = {
  left: {
    x0: 24,
    y0: 56,
    cx: 56,
    cy: 28,
    x1: 102,
    y1: 36,
    space: 4.2,
    color: "currentColor",
    clef: "treble",
    noteCount: 5,
    seed: 4,
    contour: [3, 4, 5, 6, 5],
    showSlur: true,
  },
  right: {
    x0: 240,
    y0: 34,
    cx: 294,
    cy: 22,
    x1: 334,
    y1: 46,
    space: 4.2,
    color: "currentColor",
    clef: "bass",
    noteCount: 5,
    seed: 9,
    contour: [5, 4, 3, 2, 3],
    showSlur: false,
  },
};

export function profileSpraySvg(side: "left" | "right"): string {
  const dur = side === "left" ? 11.6 : 13.4;
  const delay = side === "left" ? -2.2 : -5.1;

  return (
    `<svg viewBox="0 0 360 360" fill="none" aria-hidden="true">` +
    `<g class="theme-nocturne-anim theme-nocturne-card-float" style="animation-duration:${f2(dur)}s;animation-delay:${f2(delay)}s">` +
    curvedStaffMotif(PROFILE_SPRAY_GEOMETRY[side]) +
    `</g></svg>`
  );
}
