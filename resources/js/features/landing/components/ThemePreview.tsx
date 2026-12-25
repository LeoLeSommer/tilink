"use client";

import type { CSSProperties, ReactNode } from "react";

import useHydrated from "@/shared/hooks/useHydrated";
import {
  resolveThemeColors,
  toCssVariables,
  type ThemeColors,
  type ThemeMode,
  type TintId,
} from "@/themes/themeTokens";
import { useThemeUi } from "@/themes/themeUi";

import type { DemoThemeId } from "@/features/theme-playground";
import PageBoard from "./PageBoard";

export type ThemePreviewLook = "theme" | "wire";

export type ThemePreviewProps = {
  themeId: DemoThemeId;
  mode: ThemeMode;
  tintId?: TintId;
  hue?: number;
  colors: ThemeColors;
  backgroundOnly: boolean;
  label: string;
  look?: ThemePreviewLook;
  children?: ReactNode;
};

function ThemePreviewBackdrop({
  colors,
  mode,
  themeId,
  tintId,
}: {
  colors: ThemeColors;
  mode: ThemeMode;
  themeId: DemoThemeId;
  tintId?: TintId;
}) {
  const ui = useThemeUi(themeId);
  const hydrated = useHydrated();
  const Preview = ui?.Preview;
  const Scene = ui?.Scene;
  const Foreground = ui?.Foreground;

  return (
    <>
      <div aria-hidden="true" className="landing-preview-backdrop">
        {Preview ? (
          <Preview
            colors={colors}
            mode={mode}
            themeId={themeId}
            tintId={tintId}
          />
        ) : null}
      </div>
      {hydrated && (Scene || Foreground) ? (
        <div aria-hidden="true" className="landing-preview-scene">
          {Scene ? (
            <Scene
              colors={colors}
              compact
              contained
              mode={mode}
              themeId={themeId}
            />
          ) : null}
          {Foreground ? (
            <Foreground
              colors={colors}
              compact
              contained
              mode={mode}
              themeId={themeId}
            />
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export default function ThemePreview({
  backgroundOnly,
  children,
  colors,
  hue,
  label,
  look = "theme",
  mode,
  themeId,
  tintId,
}: ThemePreviewProps) {
  const themed = look === "theme";
  const style = themed
    ? ({
        colorScheme: mode,
        ...(hue === undefined
          ? {}
          : toCssVariables(resolveThemeColors(themeId, undefined, mode, hue))),
      } as CSSProperties)
    : {};
  const content = children ?? <PageBoard />;
  const slotClasses = [
    "landing-preview-slot",
    backgroundOnly ? "landing-preview-grid-hidden" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      aria-label={label}
      className="page-theme landing-preview"
      data-landing-preview="true"
      data-look={look}
      data-mode={themed ? mode : undefined}
      data-theme={themed ? themeId : undefined}
      data-tint={themed ? tintId : undefined}
      role="img"
      style={style}
    >
      {themed ? (
        <ThemePreviewBackdrop
          colors={colors}
          mode={mode}
          themeId={themeId}
          tintId={tintId}
        />
      ) : null}
      <div
        aria-hidden={backgroundOnly ? true : undefined}
        className={slotClasses}
      >
        {content}
      </div>
    </div>
  );
}
