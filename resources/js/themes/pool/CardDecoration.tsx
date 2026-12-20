"use client";

import type { ThemeCardDecorationProps } from "@/themes/themeUiTypes";

import { CARD_BUBBLE_COUNT } from "./bubbles";
import PoolBubbles from "./PoolBubbles";

export default function PoolCardDecoration({
  accentIndex,
}: ThemeCardDecorationProps) {
  return (
    <PoolBubbles
      className="theme-pool-card-bubbles"
      count={CARD_BUBBLE_COUNT}
      seed={accentIndex}
    />
  );
}
