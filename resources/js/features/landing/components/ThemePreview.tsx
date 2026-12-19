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
import PreviewMockPage from "./PreviewMockPage";

export type ThemePreviewProps = {
  themeId: DemoThemeId;
  mode: ThemeMode;
  tintId?: TintId;
  hue?: number;
  colors: ThemeColors;
  backgroundOnly: boolean;
  label: string;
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
      {hydrated && Scene ? (
        <div aria-hidden="true" className="landing-preview-scene">
          <Scene
            colors={colors}
            compact
            contained
            mode={mode}
            themeId={themeId}
          />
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
  mode,
  themeId,
  tintId,
}: ThemePreviewProps) {
  const style = {
    colorScheme: mode,
    ...(hue === undefined
      ? {}
      : toCssVariables(resolveThemeColors(themeId, undefined, mode, hue))),
  } as CSSProperties;
  const content = children ?? (
    <PreviewMockPage backgroundOnly={backgroundOnly} />
  );

  return (
    <div
      aria-label={label}
      className="page-theme landing-preview"
      data-landing-preview="true"
      data-mode={mode}
      data-theme={themeId}
      data-tint={tintId}
      role="img"
      style={style}
    >
      <ThemePreviewBackdrop
        colors={colors}
        mode={mode}
        themeId={themeId}
        tintId={tintId}
      />
      {backgroundOnly ? (
        <div
          aria-hidden="true"
          className="landing-film-slot landing-preview-grid-hidden"
        >
          {content}
        </div>
      ) : (
        content
      )}
    </div>
  );
}
