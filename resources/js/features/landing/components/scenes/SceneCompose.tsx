"use client";

import { useTranslation } from "react-i18next";

import type { ArrangeState } from "../../helpers/arrange";
import { PAGE_WIDGET_IDS, type PageWidgetId } from "../../helpers/timeline";
import PageBoard from "../PageBoard";

const ARRANGE_LABEL_KEYS: Record<PageWidgetId, string> = {
  text: "landing.preview.textWidget",
  event: "landing.preview.eventLabel",
  links: "landing.preview.linksLabel",
  gallery: "landing.preview.galleryLabel",
  spotify: "landing.preview.musicSource",
  "social-instagram": "landing.preview.socialInstagram",
  "social-tiktok": "landing.preview.socialTiktok",
  "social-facebook": "landing.preview.socialFacebook",
  "social-linkedin": "landing.preview.socialLinkedin",
};

const CURSOR_PATH = "M1 1 1 13.4 4.5 10.2 7.1 15.8 9.3 14.7 6.7 9.3 11.5 9.1Z";
const HAND_PATH =
  "M5 8V4.6a.9.9 0 0 1 1.8 0V3.7a.9.9 0 0 1 1.8 0v.8a.9.9 0 0 1 1.8 0v.9a.9.9 0 0 1 1.8.1V9c0 2.5-1.5 4-3.9 4H8c-1.2 0-2.1-.5-2.8-1.5L3.4 9.2c-.4-.7.5-1.4 1.1-.9L5 8.9Z";

export default function SceneCompose({
  arrange,
  copyStep,
}: {
  arrange: ArrangeState;
  copyStep: number;
}) {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="landing-scene-compose-title"
      className="landing-scene landing-scene-compose"
      data-landing-scene="compose"
    >
      <div className="landing-scene-stage" data-landing-stage="compose">
        <span aria-hidden="true" className="landing-scene-num">
          02
        </span>
        <div className="landing-shell landing-scene-inner">
          <div
            aria-hidden="true"
            className="landing-scene-visual landing-compose-visual"
          >
            <div className="landing-frame landing-scene-frame landing-compose-frame">
              <div className="landing-board-frame landing-compose-board">
                <PageBoard
                  lifted={arrange.dragged}
                  placed={PAGE_WIDGET_IDS}
                  slots={arrange.slots}
                  tone="wire"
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
            </div>
          </div>

          <div
            className="landing-copy-block landing-copy-compose"
            data-copy-step={copyStep}
          >
            <p className="landing-scene-tag landing-reveal">
              <span aria-hidden="true">02</span>
              {t("landing.scenes.compose.label")}
            </p>
            <h2
              className="landing-scene-title landing-reveal"
              id="landing-scene-compose-title"
            >
              {t("landing.scenes.compose.title")}
            </h2>
            <p className="landing-scene-body landing-reveal">
              {t("landing.scenes.compose.body")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
