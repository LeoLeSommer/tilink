"use client";

import { useTranslation } from "react-i18next";

const CHECK_PATH = "M2.4 7.3 5.4 10.2 11.8 3.6";

export default function WidgetShelf() {
  const { t } = useTranslation();

  return (
    <div className="landing-widgets">
      <span id="landing-widgets-label" className="landing-wl">
        {t("landing.widgets.label")}
      </span>
      <ul
        aria-labelledby="landing-widgets-label"
        className="landing-widget-tiles"
      >
        <li className="landing-wtile">
          <span aria-hidden="true" className="landing-wico landing-wico-text">
            Aa
          </span>
          {t("landing.widgets.text")}
        </li>
        <li className="landing-wtile">
          <span aria-hidden="true" className="landing-wico landing-wico-link">
            <svg
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.7"
              viewBox="0 0 14 14"
            >
              <path d="M5.8 8.2a2.8 2.8 0 0 0 4 .1l1.9-1.9a2.8 2.8 0 0 0-4-4l-1 1" />
              <path d="M8.2 5.8a2.8 2.8 0 0 0-4-.1l-1.9 1.9a2.8 2.8 0 0 0 4 4l1-1" />
            </svg>
          </span>
          {t("landing.widgets.links")}
        </li>
        <li className="landing-wtile">
          <span aria-hidden="true" className="landing-wico landing-wico-pic" />
          {t("landing.widgets.images")}
        </li>
        <li className="landing-wtile">
          <span aria-hidden="true" className="landing-wico landing-wico-video">
            <svg fill="currentColor" viewBox="0 0 14 14">
              <path d="M4.6 2.8 11 7l-6.4 4.2z" />
            </svg>
          </span>
          {t("landing.widgets.videos")}
        </li>
        <li className="landing-wtile">
          <span
            aria-hidden="true"
            className="landing-wico landing-wico-youtube"
          >
            <svg fill="currentColor" viewBox="0 0 14 14">
              <path d="M5 3 11 7l-6 4z" />
            </svg>
          </span>
          {t("landing.widgets.youtube")}
        </li>
        <li className="landing-wtile">
          <span
            aria-hidden="true"
            className="landing-wico landing-wico-spotify"
          >
            <svg
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
              viewBox="0 0 14 14"
            >
              <path d="M2.6 5.2c2.6-.9 5.6-.7 8.2.8M3.2 7.6c2-.7 4.4-.5 6.4.6M3.8 9.9c1.5-.5 3.3-.4 4.8.4" />
            </svg>
          </span>
          {t("landing.widgets.spotify")}
        </li>
        <li className="landing-wtile">
          <span
            aria-hidden="true"
            className="landing-wico landing-wico-bandcamp"
          >
            Bc
          </span>
          {t("landing.widgets.bandcamp")}
        </li>
        <li className="landing-wtile">
          <span aria-hidden="true" className="landing-wico landing-wico-apple">
            <svg fill="currentColor" viewBox="0 0 14 14">
              <path d="M9 2v6.2a1.6 1.6 0 1 1-1-1.5V3.4L5 4v5.2a1.6 1.6 0 1 1-1-1.5V3z" />
            </svg>
          </span>
          {t("landing.widgets.appleMusic")}
        </li>
        <li className="landing-wtile">
          <span aria-hidden="true" className="landing-wico landing-wico-deezer">
            De
          </span>
          {t("landing.widgets.deezer")}
        </li>
      </ul>
    </div>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.6"
      viewBox="0 0 16 16"
    >
      <path d={CHECK_PATH} />
    </svg>
  );
}
