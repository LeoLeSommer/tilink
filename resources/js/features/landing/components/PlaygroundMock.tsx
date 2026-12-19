"use client";

import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { PlaygroundWidgetType } from "../helpers/playground";

const PLAY_PATH = "M4.6 2.8 11 7l-6.4 4.2z";

export default function PlaygroundMock({
  type,
}: {
  type: PlaygroundWidgetType;
}) {
  const { t } = useTranslation();

  switch (type) {
    case "text":
      return (
        <div className="landing-pg-mock landing-pg-mock-text">
          <span className="landing-pg-kicker">
            {t("landing.preview.kicker")}
          </span>
          <p className="landing-pg-text-title">{t("landing.preview.title")}</p>
          <p className="landing-pg-text-body">{t("landing.preview.body")}</p>
        </div>
      );
    case "link":
      return (
        <div className="landing-pg-mock landing-pg-mock-links">
          <span className="landing-pg-linkrow">
            <Globe aria-hidden="true" />
            <span className="landing-pg-linktitle">
              {t("landing.preview.linkPortfolio")}
            </span>
          </span>
          <span className="landing-pg-linkrow">
            <Globe aria-hidden="true" />
            <span className="landing-pg-linktitle">
              {t("landing.preview.linkGithub")}
            </span>
          </span>
        </div>
      );
    case "image":
      return (
        <div
          aria-hidden="true"
          className="landing-pg-mock landing-pg-mock-image"
        />
      );
    case "spotify":
      return (
        <div className="landing-pg-mock landing-pg-mock-spotify">
          <span aria-hidden="true" className="landing-pg-mock-play">
            <svg fill="currentColor" viewBox="0 0 14 14">
              <path d={PLAY_PATH} />
            </svg>
          </span>
          <span className="landing-pg-mock-track">
            <strong>{t("landing.preview.musicTitle")}</strong>
            <em>{t("landing.preview.musicArtist")}</em>
          </span>
        </div>
      );
    case "gallery":
      return (
        <div className="landing-pg-mock landing-pg-mock-gallery">
          <i aria-hidden="true" className="landing-pg-tile" />
          <i aria-hidden="true" className="landing-pg-tile" />
          <i aria-hidden="true" className="landing-pg-tile" />
          <span className="landing-pg-chip">
            {t("landing.preview.galleryCaption")}
          </span>
        </div>
      );
  }
}
