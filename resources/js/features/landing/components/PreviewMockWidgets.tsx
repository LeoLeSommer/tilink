"use client";

import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

export type MockCardProps = {
  "data-film-widget"?: string;
  "data-film-slot"?: number;
  "data-film-lifted"?: "true" | "false";
  "data-placed"?: "true" | "false";
  style?: CSSProperties;
};

const LINK_ARROW_PATH = "M3 9 9 3M4.4 3H9v4.6";

function LinkRow({
  icon,
  subtitle,
  title,
}: {
  icon: React.ReactNode;
  subtitle: string;
  title: string;
}) {
  return (
    <span className="landing-link-row">
      <i className="landing-link-icon theme-icon">{icon}</i>
      <span className="landing-link-text">
        <b className="landing-link-title">{title}</b>
        <em className="landing-link-sub">{subtitle}</em>
      </span>
      <svg
        className="landing-link-arrow"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.6"
        viewBox="0 0 12 12"
      >
        <path d={LINK_ARROW_PATH} />
      </svg>
    </span>
  );
}

export function ProfileCard(props: MockCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className="landing-card landing-card-profile theme-card theme-profile"
      data-accent="0"
      {...props}
    >
      <div className="landing-profile-surface theme-profile-surface">
        <span className="landing-profile-avatar theme-avatar">
          {t("landing.preview.avatar")}
        </span>
        <span className="landing-profile-meta">
          <span className="landing-profile-name">
            {t("landing.preview.name")}
          </span>
          <p className="landing-profile-desc">
            {t("landing.preview.description")}
          </p>
          <span className="landing-profile-handle">
            {t("landing.preview.handle")}
          </span>
        </span>
      </div>
    </article>
  );
}

export function TextCard(props: MockCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className="landing-card landing-card-text theme-card"
      data-accent="1"
      {...props}
    >
      <div className="landing-card-body theme-card-body">
        <span className="landing-kicker">{t("landing.preview.kicker")}</span>
        <p className="landing-w-title">{t("landing.preview.title")}</p>
        <p className="landing-w-body">{t("landing.preview.body")}</p>
      </div>
    </article>
  );
}

export function LinksCard(props: MockCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className="landing-card landing-card-links theme-card"
      data-accent="2"
      {...props}
    >
      <div className="landing-card-body theme-card-body">
        <span className="landing-widget-label">
          {t("landing.preview.linksLabel")}
        </span>
        <LinkRow
          icon={
            <svg
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              viewBox="0 0 16 16"
            >
              <circle cx="8" cy="8" r="5.6" />
              <path d="M2.4 8h11.2M8 2.4c2.2 2 2.2 9.2 0 11.2M8 2.4c-2.2 2-2.2 9.2 0 11.2" />
            </svg>
          }
          subtitle={t("landing.preview.linkPortfolioSub")}
          title={t("landing.preview.linkPortfolio")}
        />
        <LinkRow
          icon={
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
          }
          subtitle={t("landing.preview.linkGithubSub")}
          title={t("landing.preview.linkGithub")}
        />
        <LinkRow
          icon={
            <svg
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.6"
              viewBox="0 0 16 16"
            >
              <rect height="8.8" rx="1.6" width="11.2" x="2.4" y="3.6" />
              <path d="m2.9 4.6 5.1 4 5.1-4" />
            </svg>
          }
          subtitle={t("landing.preview.linkLetterSub")}
          title={t("landing.preview.linkLetter")}
        />
      </div>
    </article>
  );
}

export function ImageCard(props: MockCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className="landing-card landing-card-image theme-card"
      data-accent="4"
      {...props}
    >
      <div className="landing-card-body theme-card-body">
        <span className="landing-widget-label">
          {t("landing.preview.imageLabel")}
        </span>
        <figure className="landing-image-frame">
          <i className="landing-tile landing-tile-sunset" />
          <figcaption className="landing-image-caption">
            {t("landing.preview.imageCaption")}
          </figcaption>
        </figure>
      </div>
    </article>
  );
}

export function GalleryCard(props: MockCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className="landing-card landing-card-gallery theme-card"
      data-accent="3"
      {...props}
    >
      <div className="landing-card-body theme-card-body">
        <div className="landing-gallery-head">
          <span className="landing-widget-label">
            {t("landing.preview.galleryLabel")}
          </span>
          <span className="landing-gallery-caption">
            {t("landing.preview.galleryCaption")}
          </span>
        </div>
        <div className="landing-gallery-tiles">
          <i className="landing-tile landing-tile-lagoon" />
          <i className="landing-tile landing-tile-sunset" />
          <i className="landing-tile landing-tile-cloud" />
        </div>
      </div>
    </article>
  );
}

export function MusicCard(props: MockCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className="landing-card landing-card-music theme-card"
      data-accent="5"
      {...props}
    >
      <div className="landing-card-body theme-card-body">
        <div className="landing-music-top">
          <span className="landing-music-source">
            {t("landing.preview.musicSource")}
          </span>
          <span className="landing-music-dots">
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className="landing-music-main">
          <span className="landing-music-cover">
            <i className="landing-music-sun" />
            <i className="landing-music-wave" />
          </span>
          <span className="landing-music-info">
            <b className="landing-music-title">
              {t("landing.preview.musicTitle")}
            </b>
            <em className="landing-music-artist">
              {t("landing.preview.musicArtist")}
            </em>
          </span>
        </div>
        <div className="landing-music-bar">
          <i />
        </div>
        <div className="landing-music-controls">
          <svg
            className="landing-music-side"
            fill="currentColor"
            viewBox="0 0 12 12"
          >
            <path d="M2 2h1.4v8H2zM10 2 4.6 6 10 10z" />
          </svg>
          <span className="landing-play-btn">
            <svg fill="currentColor" viewBox="0 0 12 12">
              <path d="M3 2.2 9.6 6 3 9.8z" />
            </svg>
          </span>
          <svg
            className="landing-music-side"
            fill="currentColor"
            viewBox="0 0 12 12"
          >
            <path d="M8.6 2H10v8H8.6zM2 2l5.4 4L2 10z" />
          </svg>
        </div>
      </div>
    </article>
  );
}
