"use client";

import PreviewMockCard from "@/themes/kit/PreviewMockCard";
import type { ThemePreviewProps } from "@/themes/themeUiTypes";

import { curvedStaffMotif } from "./cardSwirls";
import { NOCTURNE_PREVIEW_BACKDROP, NOCTURNE_PREVIEW_CARD } from "./palette";

export default function NocturnePreview({ colors, mode }: ThemePreviewProps) {
  const card = NOCTURNE_PREVIEW_CARD[mode];
  const flourish = curvedStaffMotif({
    x0: 8,
    y0: 50,
    cx: 82,
    cy: 12,
    x1: 168,
    y1: 38,
    space: 3.4,
    color: colors.primary,
    clef: "treble",
    noteCount: 6,
    seed: 5,
    contour: [3, 4, 5, 6, 5, 4],
    showSlur: true,
  });

  return (
    <>
      <span
        aria-hidden
        className="absolute inset-0"
        data-nocturne-preview={mode}
        style={{
          backgroundColor: colors.background,
          backgroundImage: NOCTURNE_PREVIEW_BACKDROP[mode],
        }}
      />

      <svg
        aria-hidden
        viewBox="0 0 176 64"
        className="pointer-events-none absolute left-0 top-0 h-14 w-full"
        style={{ opacity: 0.45 }}
        dangerouslySetInnerHTML={{ __html: flourish }}
      />

      <PreviewMockCard
        backgroundColor={card.surface}
        boxShadow={card.boxShadow}
        colors={colors}
      />
    </>
  );
}
