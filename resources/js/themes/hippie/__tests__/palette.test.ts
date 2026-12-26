import { HIPPIE_COLORS, HIPPIE_NEUTRALS } from "@/themes/hippie/palette";
import { contrastRatio, mixHex } from "@/themes/themeColor";

const BASE_BACKGROUNDS = [
  HIPPIE_NEUTRALS.background,
  HIPPIE_NEUTRALS.card,
  HIPPIE_NEUTRALS.muted,
];

const ACCENTS = [
  HIPPIE_COLORS.pink,
  HIPPIE_COLORS.orange,
  HIPPIE_COLORS.teal,
  HIPPIE_COLORS.purple,
  HIPPIE_COLORS.lime,
  HIPPIE_COLORS.red,
];

describe("hippie palette", () => {
  it("keeps muted body text at WCAG AA contrast on the base surfaces", () => {
    for (const background of BASE_BACKGROUNDS) {
      expect(
        contrastRatio(HIPPIE_NEUTRALS.mutedForeground, background),
        background,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps muted body text at WCAG AA contrast on the accent-tinted profile and card surfaces", () => {
    for (const accent of ACCENTS) {
      for (const tint of [0.3, 0.18]) {
        const surface = mixHex(accent, HIPPIE_COLORS.cream, 1 - tint);

        expect(
          contrastRatio(HIPPIE_NEUTRALS.mutedForeground, surface),
          `${accent} ${tint}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
