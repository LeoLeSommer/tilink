"use client";

import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import {
  ThemeDock,
  type DemoThemeId,
  type ResolvedDemoTheme,
} from "@/features/theme-playground";
import type { ThemeMode, TintId } from "@/themes/themeTokens";

import PageBoard from "../PageBoard";
import ThemePreview from "../ThemePreview";

export type SceneThemesProps = {
  backgroundOnly: boolean;
  copyStep: number;
  dockInteractive: boolean;
  hintVisible: boolean;
  onSelectHue: (hue: number) => void;
  onSelectMode: (mode: ThemeMode) => void;
  onSelectTheme: (themeId: DemoThemeId) => void;
  onSelectTint: (tintId: TintId) => void;
  onToggleBackground: () => void;
  resolved: ResolvedDemoTheme;
  themeId: DemoThemeId;
};

export default function SceneThemes({
  backgroundOnly,
  copyStep,
  dockInteractive,
  hintVisible,
  onSelectHue,
  onSelectMode,
  onSelectTheme,
  onSelectTint,
  onToggleBackground,
  resolved,
  themeId,
}: SceneThemesProps) {
  const { t } = useTranslation();
  const fieldStyle = {
    "--scene-theme-bg": resolved.colors.background,
    "--scene-theme-fg": resolved.colors.foreground,
    "--scene-theme-card": resolved.colors.card,
    "--scene-theme-primary": resolved.colors.primary,
  } as CSSProperties;

  return (
    <section
      aria-labelledby="landing-scene-themes-title"
      className="landing-scene landing-scene-themes"
      data-landing-scene="themes"
    >
      <div className="landing-scene-stage" data-landing-stage="themes">
        <div className="landing-themes-copy">
          <div
            className="landing-copy-block landing-copy-themes"
            data-copy-step={copyStep}
          >
            <p className="landing-scene-tag landing-reveal">
              <span aria-hidden="true">03</span>
              {t("landing.scenes.themes.label")}
            </p>
            <h2
              className="landing-scene-title landing-reveal"
              id="landing-scene-themes-title"
            >
              {t("landing.scenes.themes.title")}
            </h2>
            <p className="landing-scene-body landing-reveal">
              {t("landing.scenes.themes.body")}
            </p>
            <p
              className="landing-scene-hint"
              data-visible={hintVisible ? "true" : "false"}
            >
              {t("landing.scenes.themes.hint")}
            </p>
          </div>
        </div>

        <div className="landing-theme-field" style={fieldStyle}>
          <span aria-hidden="true" className="landing-theme-name">
            {t(resolved.theme.labelKey)}
          </span>
          <span
            aria-hidden="true"
            className="landing-theme-wipe"
            key={`wipe-${themeId}`}
          />
          <div className="landing-theme-preview-wrap">
            <div
              className="landing-frame landing-theme-frame"
              data-landing-anchor="themes"
            >
              <ThemePreview
                backgroundOnly={backgroundOnly}
                colors={resolved.colors}
                hue={resolved.resolvedTint.hue}
                label={t("landing.hero.previewLabel")}
                mode={resolved.resolvedMode}
                themeId={themeId}
                tintId={resolved.resolvedTint.tintId}
              >
                <div className="landing-board-frame landing-theme-board">
                  <PageBoard />
                </div>
              </ThemePreview>
            </div>
          </div>
          <div
            className="landing-theme-dock"
            data-landing-dock="true"
            inert={!dockInteractive}
          >
            <ThemeDock
              activeTintId={resolved.resolvedTint.tintId}
              backgroundOnly={backgroundOnly}
              fixedMode={resolved.fixedMode}
              hue={resolved.resolvedTint.hue}
              onSelectHue={onSelectHue}
              onSelectMode={onSelectMode}
              onSelectTheme={onSelectTheme}
              onSelectTint={onSelectTint}
              onToggleBackground={onToggleBackground}
              resolvedMode={resolved.resolvedMode}
              themeId={themeId}
              tintable={resolved.tintable}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
