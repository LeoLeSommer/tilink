"use client";

import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import {
  getTheme,
  isTintHue,
  TINTS,
  type ThemeMode,
  type TintId,
} from "@/themes/themeTokens";

import {
  DEMO_THEMES,
  themeSwatch,
  type DemoThemeId,
} from "./helpers/demoThemes";

export type ThemeDockProps = {
  themeId: DemoThemeId;
  resolvedMode: ThemeMode;
  activeTintId?: TintId;
  hue?: number;
  tintable: boolean;
  fixedMode: boolean;
  backgroundOnly: boolean;
  onSelectTheme: (themeId: DemoThemeId) => void;
  onSelectTint: (tintId: TintId) => void;
  onSelectHue: (hue: number) => void;
  onSelectMode: (mode: ThemeMode) => void;
  onToggleBackground: () => void;
};

export default function ThemeDock({
  activeTintId,
  backgroundOnly,
  fixedMode,
  hue,
  onSelectHue,
  onSelectMode,
  onSelectTheme,
  onSelectTint,
  onToggleBackground,
  resolvedMode,
  themeId,
  tintable,
}: ThemeDockProps) {
  const { t } = useTranslation();
  const theme = getTheme(themeId);
  const tinNote = !tintable
    ? t("themePlayground.fixedPalette")
    : hue !== undefined
      ? t("themePlayground.customTint")
      : t("themePlayground.dragWheel");

  return (
    <div className="landing-dock">
      <div className="landing-dock-head">
        <p className="landing-dock-caption">
          <strong>{t(theme.labelKey)}</strong>
          <span>{t(theme.taglineKey)}</span>
        </p>
        <div className="landing-dock-head-right">
          <button
            aria-label={t("themePlayground.showBackground")}
            aria-pressed={backgroundOnly}
            className="landing-bg-toggle"
            data-landing-bg-toggle="true"
            onClick={onToggleBackground}
            title={t("themePlayground.showBackgroundHint")}
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
              viewBox="0 0 14 14"
            >
              <path d="M1.3 7S3.4 3.3 7 3.3 12.7 7 12.7 7 10.6 10.7 7 10.7 1.3 7 1.3 7Z" />
              <circle cx="7" cy="7" r="1.7" />
            </svg>
            <span className="landing-bg-toggle-label">
              {t("themePlayground.showBackground")}
            </span>
          </button>
          <div
            aria-label={t("themePlayground.modeGroupLabel")}
            className="landing-seg"
            role="group"
          >
            <button
              aria-pressed={resolvedMode === "light"}
              data-landing-mode="light"
              disabled={fixedMode}
              onClick={() => onSelectMode("light")}
              title={fixedMode ? t("themePlayground.fixedModeHint") : undefined}
              type="button"
            >
              <svg
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
                viewBox="0 0 12 12"
              >
                <circle cx="6" cy="6" r="2.2" />
                <path d="M6 1v1.4M6 9.6V11M1 6h1.4M9.6 6H11M2.4 2.4l1 1M8.6 8.6l1 1M9.6 2.4l-1 1M3.4 8.6l-1 1" />
              </svg>
              {t("theme.modeLight")}
            </button>
            <button
              aria-pressed={resolvedMode === "dark"}
              data-landing-mode="dark"
              disabled={fixedMode}
              onClick={() => onSelectMode("dark")}
              title={fixedMode ? t("themePlayground.fixedModeHint") : undefined}
              type="button"
            >
              <svg
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.5"
                viewBox="0 0 14 14"
              >
                <path d="M10.4 8.1A4.4 4.4 0 0 1 5.9 3.6a4.4 4.4 0 1 0 4.5 4.5Z" />
              </svg>
              {t("theme.modeDark")}
            </button>
          </div>
        </div>
      </div>

      <div
        aria-label={t("themePlayground.themeGroupLabel")}
        className="landing-chips"
        role="group"
      >
        {DEMO_THEMES.map((demoTheme) => (
          <button
            aria-pressed={demoTheme.id === themeId}
            className="landing-chip"
            data-landing-theme={demoTheme.id}
            key={demoTheme.id}
            onClick={() => onSelectTheme(demoTheme.id as DemoThemeId)}
            title={`${t(demoTheme.labelKey)} — ${t(demoTheme.taglineKey)}`}
            type="button"
          >
            <span
              aria-hidden="true"
              className="landing-chip-sw"
              style={{ background: themeSwatch(demoTheme.id as DemoThemeId) }}
            />
            {t(demoTheme.labelKey)}
          </button>
        ))}
        <span
          className="landing-chip-more"
          title={t("themePlayground.moreSoon")}
        >
          {t("themePlayground.more")}
        </span>
      </div>

      <div
        className={`landing-tint-row${tintable ? "" : " landing-tint-row-disabled"}`}
      >
        <span className="landing-tint-label">
          {t("themePlayground.tintLabel")}
        </span>
        <div
          aria-label={t("theme.tintLabel")}
          className="landing-tint-swatches"
          role="group"
        >
          {TINTS.map((tint) => (
            <button
              aria-label={t(tint.labelKey)}
              aria-pressed={
                tintable && hue === undefined && activeTintId === tint.id
              }
              className="landing-tint-sw"
              data-landing-tint={tint.id}
              disabled={!tintable}
              key={tint.id}
              onClick={() => onSelectTint(tint.id)}
              style={
                {
                  "--sw": `linear-gradient(135deg, ${tint.light} 0 50%, ${tint.dark} 50% 100%)`,
                } as CSSProperties
              }
              title={t(tint.labelKey)}
              type="button"
            />
          ))}
        </div>
        <label className="landing-hue-wrap">
          <span className="landing-sr-only">{t("theme.tintHueLabel")}</span>
          <input
            aria-label={t("theme.tintHueLabel")}
            className="landing-hue"
            data-landing-hue="true"
            disabled={!tintable}
            max="359"
            min="0"
            onChange={(event) => {
              const value = Number(event.currentTarget.value);

              if (isTintHue(value)) {
                onSelectHue(value);
              }
            }}
            step="1"
            type="range"
            value={hue ?? 0}
          />
          <output className="landing-hue-out">
            {hue === undefined ? "" : t("theme.tintHueValue", { value: hue })}
          </output>
        </label>
        <span className="landing-tint-note">{tinNote}</span>
      </div>
    </div>
  );
}
