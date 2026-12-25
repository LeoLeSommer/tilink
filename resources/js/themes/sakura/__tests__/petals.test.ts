import { describe, expect, it } from "vitest";

import { SAKURA_PETAL_COLORS } from "@/themes/sakura/palette";
import { sakuraPetals } from "@/themes/sakura/petals";

const CSS_LENGTHS: Record<
  keyof Omit<ReturnType<typeof sakuraPetals>[number], "color">,
  RegExp
> = {
  top: /^-?\d+\.\d%$/,
  width: /^\d+\.\dpx$/,
  duration: /^\d+\.\ds$/,
  delay: /^-?\d+\.\ds$/,
  drift: /^-?\d+\.\dvh$/,
};

describe("sakura petals", () => {
  it("generates 38 petals normally and 18 in compact mode", () => {
    expect(sakuraPetals(false)).toHaveLength(38);
    expect(sakuraPetals(true)).toHaveLength(18);
  });

  it("is deterministic and matches the validated mockup sequence", () => {
    const normal = sakuraPetals(false);
    const compact = sakuraPetals(true);

    expect(normal[0]).toEqual({
      top: "-2.1%",
      width: "22.4px",
      duration: "12.1s",
      delay: "-5.6s",
      drift: "1.4vh",
      color: "#F7B6C8",
    });
    expect(normal[1]).toEqual({
      top: "57.3%",
      width: "22.0px",
      duration: "13.2s",
      delay: "-12.3s",
      drift: "-6.5vh",
      color: "#F29AB4",
    });
    expect(normal[37]).toEqual({
      top: "14.7%",
      width: "17.8px",
      duration: "11.7s",
      delay: "-13.7s",
      drift: "-4.2vh",
      color: "#F29AB4",
    });
    expect(compact).toEqual(normal.slice(0, 18));
    expect(sakuraPetals(false)).toEqual(normal);
  });

  it("keeps every delay at or before zero so the sky is populated on first paint", () => {
    for (const petal of sakuraPetals(false)) {
      expect(parseFloat(petal.delay)).toBeLessThanOrEqual(0);
    }
  });

  it("cycles through the sakura petal palette", () => {
    sakuraPetals(false).forEach((petal, index) => {
      expect(petal.color).toBe(SAKURA_PETAL_COLORS[index % 6]);
    });
  });

  it("emits CSS lengths and percentages for every inline custom property", () => {
    for (const petal of sakuraPetals(false)) {
      expect(petal.top).toMatch(CSS_LENGTHS.top);
      expect(petal.width).toMatch(CSS_LENGTHS.width);
      expect(petal.duration).toMatch(CSS_LENGTHS.duration);
      expect(petal.delay).toMatch(CSS_LENGTHS.delay);
      expect(petal.drift).toMatch(CSS_LENGTHS.drift);
    }
  });
});
