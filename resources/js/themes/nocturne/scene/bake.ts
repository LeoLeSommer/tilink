import type { ThemeMode } from "@/themes/themeTypes";

import { renderTile } from "../measureTiles";
import {
  NOCTURNE_HALO_STYLES,
  NOCTURNE_INK_COLORS,
  POT_H,
  POT_W,
  RIBBON_SPECS,
  type RibbonSpec,
} from "../params";

export type BakedTile = {
  canvas: HTMLCanvasElement;
  svgUrl: string;
};

export type BakedPair = {
  light: BakedTile;
  dark: BakedTile;
};

const svgUrlCache = new Map<string, string>();

export function tileSvgUrl(spec: RibbonSpec, mode: ThemeMode): string {
  const key = `${spec.id}:${mode}`;
  const cached = svgUrlCache.get(key);

  if (cached) {
    return cached;
  }

  const ink = NOCTURNE_INK_COLORS[mode][spec.depth];
  const tile = renderTile({
    motif: spec.motif,
    clef: spec.clef,
    keySharps: spec.keySharps,
    keyFlats: spec.keyFlats,
    seed: spec.seed,
    space: 10.5,
    ink,
  });

  svgUrlCache.set(key, tile.svgUrl);

  return tile.svgUrl;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unable to decode Nocturne tile SVG"));
    img.src = src;
  });
}

async function bakePotTile(
  spec: RibbonSpec,
  mode: ThemeMode,
): Promise<BakedTile> {
  // Yield before SVG string generation and raster baking so concurrent tile work
  // spreads over macrotasks instead of blocking the first interactive paint.
  await new Promise<void>((resolve) => setTimeout(resolve, 0));

  const svgUrl = tileSvgUrl(spec, mode);
  const img = await loadImage(svgUrl);
  const canvas = document.createElement("canvas");

  canvas.width = POT_W;
  canvas.height = POT_H;

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("2D canvas unavailable for Nocturne tile bake");
  }

  const halo = NOCTURNE_HALO_STYLES[mode];

  // Transparent ink-only texture: halo pass around each stroke/glyph silhouette
  // (no paper sheet, no paper gradient, no rays), then crisp ink pass on top.
  ctx.clearRect(0, 0, POT_W, POT_H);
  ctx.save();
  ctx.shadowColor = halo.color;
  ctx.shadowBlur = halo.blur;
  ctx.drawImage(img, 0, 0, POT_W, POT_H);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.drawImage(img, 0, 0, POT_W, POT_H);
  ctx.restore();

  return { canvas, svgUrl };
}

const pairCache = new Map<string, Promise<BakedPair>>();

export function loadBakedPair(spec: RibbonSpec): Promise<BakedPair> {
  const existing = pairCache.get(spec.id);

  if (existing) {
    return existing;
  }

  const pair = Promise.all([
    bakePotTile(spec, "light"),
    bakePotTile(spec, "dark"),
  ]).then(([light, dark]) => ({ light, dark }));

  pairCache.set(spec.id, pair);

  return pair;
}

export function loadAllBakedPairs(): Promise<BakedPair[]> {
  return Promise.all(RIBBON_SPECS.map((spec) => loadBakedPair(spec)));
}
