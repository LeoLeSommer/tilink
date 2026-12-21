"use client";

import { useTranslation } from "react-i18next";

import PageBoard from "../PageBoard";

const LINK_PATH =
  "M6.8 9.2a3.2 3.2 0 0 0 4.5 0l1.5-1.5a3.2 3.2 0 0 0-4.5-4.5L7.1 4.4M9.2 6.8a3.2 3.2 0 0 0-4.5 0L3.2 8.3a3.2 3.2 0 0 0 4.5 4.5l1.2-1.2";

export default function SceneShare({
  copyStep,
  phase,
}: {
  copyStep: number;
  phase: number;
}) {
  const { t } = useTranslation();
  const handle = t("landing.preview.handle");
  const slash = handle.indexOf("/");
  const host = slash >= 0 ? handle.slice(0, slash + 1) : handle;
  const path = slash >= 0 ? handle.slice(slash + 1) : "";

  return (
    <section
      aria-labelledby="landing-scene-share-title"
      className="landing-scene landing-scene-share"
      data-landing-scene="share"
    >
      <div className="landing-scene-stage" data-landing-stage="share">
        <span aria-hidden="true" className="landing-scene-num">
          04
        </span>
        <div className="landing-shell landing-scene-inner">
          <div
            className="landing-copy-block landing-copy-share"
            data-copy-step={copyStep}
          >
            <p className="landing-scene-tag landing-reveal">
              <span aria-hidden="true">04</span>
              {t("landing.scenes.share.label")}
            </p>
            <h2
              className="landing-scene-title landing-reveal"
              id="landing-scene-share-title"
            >
              {t("landing.scenes.share.title")}
            </h2>
            <p className="landing-scene-body landing-reveal">
              {t("landing.scenes.share.body")}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="landing-scene-visual landing-share-visual"
            data-share-phase={phase}
          >
            <div className="landing-share-card">
              <div className="landing-frame landing-share-frame">
                <div className="landing-board-frame landing-share-board">
                  <PageBoard tone="wire" />
                </div>
              </div>
              <span className="landing-share-badge">
                <svg
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                  viewBox="0 0 16 16"
                >
                  <path d={LINK_PATH} />
                </svg>
              </span>
            </div>
            <p className="landing-share-url">
              <span className="landing-share-line landing-share-host">
                <span>{host}</span>
              </span>
              <span className="landing-share-line landing-share-path">
                <span>{path}</span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
