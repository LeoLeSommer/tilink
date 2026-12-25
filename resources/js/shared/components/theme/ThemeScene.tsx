"use client";

import ThemeWallpaper from "@/shared/components/theme/ThemeWallpaper";
import useHydrated from "@/shared/hooks/useHydrated";
import useTheme from "@/shared/hooks/useTheme";
import useViewportWidth from "@/shared/hooks/useViewportWidth";
import { useThemeUi } from "@/themes/themeUi";

export type ThemeSceneProps = {
  contained?: boolean;
};

export default function ThemeScene({ contained = false }: ThemeSceneProps) {
  const hydrated = useHydrated();
  const width = useViewportWidth();
  const { colors, mode, themeId } = useTheme();
  const ui = useThemeUi(themeId);
  const compact = contained || width < 640;
  const Scene = ui?.Scene;
  const Foreground = ui?.Foreground;

  return (
    <>
      <ThemeWallpaper contained={contained} />

      {hydrated && Scene ? (
        <div
          aria-hidden
          className={
            "pointer-events-none z-0 overflow-hidden " +
            (contained ? "absolute inset-0" : "fixed inset-0")
          }
        >
          <Scene
            colors={colors}
            compact={compact}
            contained={contained}
            mode={mode}
            themeId={themeId}
          />
        </div>
      ) : null}

      {hydrated && Foreground ? (
        <div
          aria-hidden
          className={
            "pointer-events-none z-[15] overflow-hidden " +
            (contained ? "absolute inset-0" : "fixed inset-0")
          }
        >
          <Foreground
            colors={colors}
            compact={compact}
            contained={contained}
            mode={mode}
            themeId={themeId}
          />
        </div>
      ) : null}
    </>
  );
}
