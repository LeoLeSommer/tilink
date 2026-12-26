"use client";

import { Check, Lock } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import {
  resolveThemeColors,
  type ThemeEntry,
  type ThemeMode,
  type TintId,
} from "@/themes/themeTokens";
import { useThemeUi } from "@/themes/themeUi";

export type ThemePickerCardProps = {
  theme: ThemeEntry;
  tintId?: TintId;
  hue?: number;
  mode: ThemeMode;
  selected: boolean;
  locked?: boolean;
  onPress: () => void;
};

export default function ThemePickerCard({
  theme,
  tintId,
  hue,
  mode,
  selected,
  locked = false,
  onPress,
}: ThemePickerCardProps) {
  const { t } = useTranslation();
  const id = useId();
  const titleId = `${id}-title`;
  const taglineId = `${id}-tagline`;
  const badgeId = `${id}-badge`;
  const labelledBy = locked
    ? `${titleId} ${taglineId} ${badgeId}`
    : `${titleId} ${taglineId}`;
  const colors = resolveThemeColors(theme.id, tintId, mode, hue);
  const ui = useThemeUi(theme.id);
  const Preview = ui?.Preview;
  const className = `theme-option flex w-full flex-col gap-2 rounded-2xl border p-2 text-left transition active:scale-[0.98] ${
    selected
      ? "border-ring bg-surface"
      : "border-border bg-background hover:bg-muted"
  }`;

  return (
    <button
      aria-labelledby={labelledBy}
      aria-pressed={selected}
      className={className}
      onClick={onPress}
      type="button"
    >
      <span className="relative flex h-28 overflow-hidden rounded-xl px-3">
        {Preview ? (
          <Preview
            colors={colors}
            mode={mode}
            themeId={theme.id}
            tintId={tintId}
          />
        ) : (
          <span
            aria-hidden
            className="my-auto h-16 w-full animate-pulse rounded-xl"
            style={{ backgroundColor: colors.card }}
          />
        )}
      </span>

      <span className="flex items-center justify-between gap-1 px-1">
        <span className="flex min-w-0 flex-col">
          <span
            className={`truncate text-sm font-semibold ${
              selected ? "text-primary" : "text-foreground"
            }`}
            id={titleId}
          >
            {t(theme.labelKey)}
          </span>
          <span
            className="truncate text-[11px] text-muted-foreground"
            id={taglineId}
          >
            {t(theme.taglineKey)}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {locked && selected ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check aria-hidden className="size-3" />
            </span>
          ) : null}

          {locked ? (
            <span
              className="flex shrink-0 items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
              id={badgeId}
            >
              <Lock aria-hidden className="size-3" />
              {t("theme.premiumBadge")}
            </span>
          ) : (
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                selected
                  ? "bg-primary text-primary-foreground"
                  : "border border-border"
              }`}
            >
              {selected ? <Check className="size-3" /> : null}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
