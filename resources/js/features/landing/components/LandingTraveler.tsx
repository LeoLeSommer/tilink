"use client";

import { forwardRef, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import type {
  DemoThemeId,
  ResolvedDemoTheme,
} from "@/features/theme-playground";

import type { ArrangeState } from "../helpers/arrange";
import type { PageWidgetId } from "../helpers/timeline";
import { ARRANGE_LABEL_KEYS, type TravelerLook } from "../helpers/traveler";
import PageBoard from "./PageBoard";
import ThemePreview from "./ThemePreview";

const CURSOR_PATH = "M1 1 1 13.4 4.5 10.2 7.1 15.8 9.3 14.7 6.7 9.3 11.5 9.1Z";
const HAND_PATH =
  "M5 8V4.6a.9.9 0 0 1 1.8 0V3.7a.9.9 0 0 1 1.8 0v.8a.9.9 0 0 1 1.8 0v.9a.9.9 0 0 1 1.8.1V9c0 2.5-1.5 4-3.9 4H8c-1.2 0-2.1-.5-2.8-1.5L3.4 9.2c-.4-.7.5-1.4 1.1-.9L5 8.9Z";

export type LandingTravelerProps = {
  look: TravelerLook;
  arrange: ArrangeState;
  backgroundOnly: boolean;
  lifted: PageWidgetId | null;
  placed: readonly PageWidgetId[];
  resolved: ResolvedDemoTheme;
  showSlots: boolean;
  slots?: Record<PageWidgetId, number>;
  themeId: DemoThemeId;
};

const LandingTraveler = forwardRef<HTMLDivElement, LandingTravelerProps>(
  function LandingTraveler(
    {
      arrange,
      backgroundOnly,
      lifted,
      look,
      placed,
      resolved,
      showSlots,
      slots,
      themeId,
    },
    ref,
  ) {
    const { t } = useTranslation();
    const themed = look === "themes";
    const frameStyle = {
      "--scene-theme-bg": resolved.colors.background,
      "--scene-theme-fg": resolved.colors.foreground,
      "--scene-theme-card": resolved.colors.card,
      "--scene-theme-primary": resolved.colors.primary,
    } as CSSProperties;

    return (
      <div
        aria-hidden="true"
        className="landing-traveler"
        data-landing-traveler="true"
        data-look={look}
        ref={ref}
      >
        <div className="landing-traveler-frame" style={frameStyle}>
          <ThemePreview
            backgroundOnly={themed ? backgroundOnly : false}
            colors={resolved.colors}
            hue={resolved.resolvedTint.hue}
            label={t("landing.hero.previewLabel")}
            look={themed ? "theme" : "wire"}
            mode={resolved.resolvedMode}
            themeId={themeId}
            tintId={resolved.resolvedTint.tintId}
          >
            <div className="landing-board-frame landing-traveler-board">
              <PageBoard
                lifted={look === "compose" ? lifted : null}
                placed={placed}
                showSlots={showSlots}
                slots={slots}
                tone={themed ? "theme" : "wire"}
              />
              <div aria-hidden="true" className="landing-compose-layer">
                {arrange.targetSlot === null ? null : (
                  <span
                    className="landing-compose-target"
                    data-page-slot={arrange.targetSlot}
                  />
                )}
                <span
                  className="landing-compose-cursor"
                  data-visible={arrange.cursor.visible ? "true" : "false"}
                  data-state={arrange.cursor.state}
                >
                  <svg
                    className="landing-cursor-arrow"
                    fill="currentColor"
                    viewBox="0 0 16 16"
                  >
                    <path d={CURSOR_PATH} />
                  </svg>
                  <svg
                    className="landing-cursor-hand"
                    fill="currentColor"
                    viewBox="0 0 16 16"
                  >
                    <path d={HAND_PATH} />
                  </svg>
                  {arrange.cursor.labelWidget === null ? null : (
                    <span className="landing-cursor-label">
                      {t(ARRANGE_LABEL_KEYS[arrange.cursor.labelWidget])}
                    </span>
                  )}
                </span>
              </div>
            </div>
          </ThemePreview>
        </div>
      </div>
    );
  },
);

export default LandingTraveler;
