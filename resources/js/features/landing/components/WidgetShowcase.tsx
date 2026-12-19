"use client";

import { useTranslation } from "react-i18next";

import { WIDGET_MODELS } from "@/features/home/widgets/models";
import type { WidgetType } from "@/features/home/widgets/types";

import { LandingSectionHeading } from "./chrome";

const SHOWCASE_TYPES: readonly WidgetType[] = [
  "text",
  "link",
  "image",
  "video",
  "youtube",
  "spotify",
  "bandcamp",
  "apple_music",
  "deezer",
  "gallery",
];

const ICON_CLASSES: Record<WidgetType, string> = {
  text: "landing-wico landing-wico-text",
  link: "landing-wico landing-wico-link",
  image: "landing-wico landing-wico-pic",
  video: "landing-wico landing-wico-video",
  youtube: "landing-wico landing-wico-youtube",
  spotify: "landing-wico landing-wico-spotify",
  bandcamp: "landing-wico landing-wico-bandcamp",
  apple_music: "landing-wico landing-wico-apple",
  deezer: "landing-wico landing-wico-deezer",
  gallery: "landing-wico landing-wico-pic",
  shop: "landing-wico landing-wico-pic",
};

const PLAY_PATH = "M4.6 2.8 11 7l-6.4 4.2z";

function Glyph({ type }: { type: WidgetType }) {
  switch (type) {
    case "text":
      return <>Aa</>;
    case "bandcamp":
      return <>Bc</>;
    case "deezer":
      return <>De</>;
    case "link":
      return (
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
      );
    case "video":
    case "youtube":
      return (
        <svg fill="currentColor" viewBox="0 0 14 14">
          <path d={PLAY_PATH} />
        </svg>
      );
    case "spotify":
      return (
        <svg
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.5"
          viewBox="0 0 14 14"
        >
          <path d="M2.6 5.2c2.6-.9 5.6-.7 8.2.8M3.2 7.6c2-.7 4.4-.5 6.4.6M3.8 9.9c1.5-.5 3.3-.4 4.8.4" />
        </svg>
      );
    case "apple_music":
      return (
        <svg fill="currentColor" viewBox="0 0 14 14">
          <path d="M9 2v6.2a1.6 1.6 0 1 1-1-1.5V3.4L5 4v5.2a1.6 1.6 0 1 1-1-1.5V3z" />
        </svg>
      );
    case "image":
    case "gallery":
    case "shop":
      return null;
  }
}

function LinkMock() {
  const { t } = useTranslation();
  const links = [
    {
      icon: (
        <svg
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          viewBox="0 0 16 16"
        >
          <circle cx="8" cy="8" r="5.6" />
          <path d="M2.4 8h11.2M8 2.4c2.2 2 2.2 9.2 0 11.2M8 2.4c-2.2 2-2.2 9.2 0 11.2" />
        </svg>
      ),
      sub: t("landing.preview.linkPortfolioSub"),
      title: t("landing.preview.linkPortfolio"),
    },
    {
      icon: (
        <svg
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          viewBox="0 0 16 16"
        >
          <path d="M5.6 5.2 2.9 8l2.7 2.8M10.4 5.2 13.1 8l-2.7 2.8M9 3.6 7 12.4" />
        </svg>
      ),
      sub: t("landing.preview.linkGithubSub"),
      title: t("landing.preview.linkGithub"),
    },
  ];

  return (
    <div className="landing-wdemo-mock landing-wdemo-links">
      {links.map((link) => (
        <span className="landing-wdemo-linkrow" key={link.title}>
          <i className="landing-wdemo-linkicon">{link.icon}</i>
          <span className="landing-wdemo-linktext">
            <b className="landing-wdemo-linktitle">{link.title}</b>
            <em className="landing-wdemo-linksub">{link.sub}</em>
          </span>
        </span>
      ))}
    </div>
  );
}

function AudioMock({
  source,
}: {
  source: "spotify" | "apple_music" | "deezer" | "bandcamp";
}) {
  const { t } = useTranslation();

  if (source === "bandcamp") {
    return (
      <div className="landing-wdemo-mock landing-wdemo-audio landing-wdemo-audio-bandcamp">
        <span className="landing-wdemo-cover landing-wdemo-cover-bandcamp" />
        <span className="landing-wdemo-audio-info">
          <b className="landing-wdemo-audio-title">
            {t("landing.widgets.demo.bandcampTitle")}
          </b>
          <em className="landing-wdemo-audio-sub">
            {t("landing.widgets.demo.bandcampSub")}
          </em>
        </span>
        <span className="landing-wdemo-tracks">
          <i />
          <i />
          <i />
        </span>
      </div>
    );
  }

  if (source === "deezer") {
    return (
      <div className="landing-wdemo-mock landing-wdemo-audio landing-wdemo-audio-deezer">
        <span className="landing-wdemo-eq">
          {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
            <i key={bar} />
          ))}
        </span>
        <span className="landing-wdemo-audio-info">
          <b className="landing-wdemo-audio-title">
            {t("landing.preview.musicTitle")}
          </b>
          <em className="landing-wdemo-audio-sub">
            {t("landing.preview.musicArtist")}
          </em>
        </span>
      </div>
    );
  }

  return (
    <div
      className={`landing-wdemo-mock landing-wdemo-audio landing-wdemo-audio-${source === "apple_music" ? "apple" : "spotify"}`}
    >
      <span
        className={`landing-wdemo-cover landing-wdemo-cover-${source === "apple_music" ? "apple" : "spotify"}`}
      />
      <span className="landing-wdemo-audio-info">
        <b className="landing-wdemo-audio-title">
          {t("landing.preview.musicTitle")}
        </b>
        <em className="landing-wdemo-audio-sub">
          {t("landing.preview.musicArtist")}
        </em>
      </span>
      <span className="landing-wdemo-progress landing-wdemo-audio-progress">
        <i />
      </span>
      <span className="landing-wdemo-audio-foot">
        <b className="landing-wdemo-audio-time">
          {t("landing.widgets.demo.audioLength")}
        </b>
        <span className="landing-wdemo-play landing-wdemo-audio-play">
          <svg fill="currentColor" viewBox="0 0 12 12">
            <path d="M3 2.2 9.6 6 3 9.8z" />
          </svg>
        </span>
      </span>
    </div>
  );
}

function WidgetMock({ type }: { type: WidgetType }) {
  const { t } = useTranslation();

  switch (type) {
    case "text":
      return (
        <div className="landing-wdemo-mock landing-wdemo-text">
          <span className="landing-wdemo-kicker">
            {t("landing.preview.kicker")}
          </span>
          <p className="landing-wdemo-title">{t("landing.preview.title")}</p>
          <p className="landing-wdemo-copy">{t("landing.preview.body")}</p>
        </div>
      );
    case "link":
      return <LinkMock />;
    case "image":
      return (
        <div className="landing-wdemo-mock">
          <span className="landing-wdemo-photo">
            <span className="landing-wdemo-chip">
              {t("landing.preview.galleryCaption")}
            </span>
          </span>
        </div>
      );
    case "video":
      return (
        <div className="landing-wdemo-mock">
          <span className="landing-wdemo-video">
            <span className="landing-wdemo-play">
              <svg fill="currentColor" viewBox="0 0 14 14">
                <path d={PLAY_PATH} />
              </svg>
            </span>
            <span className="landing-wdemo-progress">
              <i />
            </span>
            <span className="landing-wdemo-video-foot">
              <b>{t("landing.widgets.demo.videoTitle")}</b>
              <em>{t("landing.widgets.demo.videoLength")}</em>
            </span>
          </span>
        </div>
      );
    case "youtube":
      return (
        <div className="landing-wdemo-mock">
          <span className="landing-wdemo-video landing-wdemo-youtube">
            <span className="landing-wdemo-play landing-wdemo-play-red">
              <svg fill="currentColor" viewBox="0 0 14 14">
                <path d={PLAY_PATH} />
              </svg>
            </span>
            <b className="landing-wdemo-video-title">
              {t("landing.widgets.demo.videoTitle")}
            </b>
          </span>
        </div>
      );
    case "spotify":
      return <AudioMock source="spotify" />;
    case "bandcamp":
      return <AudioMock source="bandcamp" />;
    case "apple_music":
      return <AudioMock source="apple_music" />;
    case "deezer":
      return <AudioMock source="deezer" />;
    case "gallery":
      return (
        <div className="landing-wdemo-mock">
          <span className="landing-wdemo-gallery">
            <i className="landing-tile landing-tile-lagoon" />
            <i className="landing-tile landing-tile-sunset" />
            <i className="landing-tile landing-tile-cloud" />
            <span className="landing-wdemo-chip landing-wdemo-gallery-chip">
              {t("landing.preview.galleryCaption")}
            </span>
          </span>
        </div>
      );
  }
}

export default function WidgetShowcase() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="landing-widgets-title"
      className="landing-section landing-widgets-showcase"
      id="widgets"
    >
      <div className="landing-shell">
        <LandingSectionHeading
          description={t("landing.widgets.description")}
          eyebrow={t("landing.widgets.label")}
          id="landing-widgets-title"
          title={t("landing.widgets.title")}
        />
        <div className="landing-wdemo-grid">
          {SHOWCASE_TYPES.map((type) => (
            <article
              className="landing-wdemo"
              data-landing-widget={type}
              key={type}
            >
              <header className="landing-wdemo-head">
                <span aria-hidden="true" className={ICON_CLASSES[type]}>
                  <Glyph type={type} />
                </span>
                <h3 className="landing-wdemo-label">
                  {t(WIDGET_MODELS[type].add.labelKey)}
                </h3>
              </header>
              <div aria-hidden="true" className="landing-wdemo-body">
                <WidgetMock type={type} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
