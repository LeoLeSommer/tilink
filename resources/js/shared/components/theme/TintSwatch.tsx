"use client";

import { useTranslation } from "react-i18next";

import useTheme from "@/shared/hooks/useTheme";
import { pickContrastColor } from "@/themes/themeColor";
import { getTint, type TintId } from "@/themes/themeTokens";

export type TintSwatchProps = {
  tintId: TintId;
  selected: boolean;
  onPress: () => void;
};

export default function TintSwatch({
  tintId,
  selected,
  onPress,
}: TintSwatchProps) {
  const { t } = useTranslation();
  const { mode } = useTheme();
  const tint = getTint(tintId);
  const color = tint[mode];

  return (
    <button
      aria-label={t(tint.labelKey)}
      aria-pressed={selected}
      className="flex h-11 w-11 items-center justify-center rounded-full transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none active:scale-90"
      onClick={onPress}
      type="button"
    >
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-full border-2 ${
          selected ? "border-ring" : "border-transparent"
        }`}
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold"
          style={{ backgroundColor: color, color: pickContrastColor(color) }}
        >
          {selected ? "✓" : null}
        </span>
      </span>
    </button>
  );
}
