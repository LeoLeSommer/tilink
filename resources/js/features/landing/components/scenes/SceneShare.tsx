"use client";

import { useTranslation } from "react-i18next";

import { usePreviewHandle } from "../LandingPreviewContext";

export default function SceneShare({
  copyStep,
  phase,
}: {
  copyStep: number;
  phase: number;
}) {
  const { t } = useTranslation();
  const handle = usePreviewHandle();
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
