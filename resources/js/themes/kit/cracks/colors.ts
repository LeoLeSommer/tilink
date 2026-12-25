export type UnitRgb = [number, number, number];

const HEX_PATTERN = /^#([0-9a-f]{6})$/i;
const RGB_PATTERN = /^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)/i;
const SRGB_PATTERN = /^color\(srgb\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)/i;
const HEX_RADIX = 16;
const MAX_CHANNEL = 255;
const MAX_RED = 16;
const MAX_GREEN = 8;

function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function cssColorToUnitRgb(value: string): UnitRgb {
  const color = value.trim();
  const hex = HEX_PATTERN.exec(color);

  if (hex) {
    const numeric = Number.parseInt(hex[1], HEX_RADIX);

    return [
      ((numeric >> MAX_RED) & MAX_CHANNEL) / MAX_CHANNEL,
      ((numeric >> MAX_GREEN) & MAX_CHANNEL) / MAX_CHANNEL,
      (numeric & MAX_CHANNEL) / MAX_CHANNEL,
    ];
  }

  const rgb = RGB_PATTERN.exec(color);

  if (rgb) {
    return [
      clampUnit(Number(rgb[1]) / MAX_CHANNEL),
      clampUnit(Number(rgb[2]) / MAX_CHANNEL),
      clampUnit(Number(rgb[3]) / MAX_CHANNEL),
    ];
  }

  const srgb = SRGB_PATTERN.exec(color);

  if (srgb) {
    return [
      clampUnit(Number(srgb[1])),
      clampUnit(Number(srgb[2])),
      clampUnit(Number(srgb[3])),
    ];
  }

  throw new Error(`Unsupported CSS color: ${value}`);
}
