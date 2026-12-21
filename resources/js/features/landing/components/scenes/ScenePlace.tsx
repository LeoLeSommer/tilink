"use client";

import { useTranslation } from "react-i18next";

import { ARRANGE_INITIAL_SLOTS } from "../../helpers/arrange";
import type { PageWidgetId } from "../../helpers/timeline";
import PageBoard from "../PageBoard";

export default function ScenePlace({
  copyStep,
  placed,
}: {
  copyStep: number;
  placed: readonly PageWidgetId[];
}) {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="landing-scene-place-title"
      className="landing-scene landing-scene-place"
      data-landing-scene="place"
    >
      <div className="landing-scene-stage" data-landing-stage="place">
        <span aria-hidden="true" className="landing-scene-num">
          01
        </span>
        <div className="landing-shell landing-scene-inner">
          <div
            className="landing-copy-block landing-copy-place"
            data-copy-step={copyStep}
          >
            <p className="landing-scene-tag landing-reveal">
              <span aria-hidden="true">01</span>
              {t("landing.scenes.place.label")}
            </p>
            <h2
              className="landing-scene-title landing-reveal"
              id="landing-scene-place-title"
            >
              {t("landing.scenes.place.title")}
            </h2>
            <p className="landing-scene-body landing-reveal">
              {t("landing.scenes.place.body")}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="landing-scene-visual landing-place-visual"
          >
            <div
              className="landing-frame landing-scene-frame"
              data-landing-anchor="place"
            >
              <div
                aria-hidden="true"
                className="landing-board-frame landing-place-board"
              >
                <PageBoard
                  placed={placed}
                  showSlots
                  slots={ARRANGE_INITIAL_SLOTS}
                  tone="wire"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
