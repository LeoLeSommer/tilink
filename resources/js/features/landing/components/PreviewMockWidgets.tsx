"use client";

import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { SocialIcon } from "react-social-icons";

import { usePreviewHandle } from "./LandingPreviewContext";

export type MockCardProps = {
  "data-page-widget"?: string;
  "data-page-slot"?: number;
  "data-page-lifted"?: "true" | "false";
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
  const handle = usePreviewHandle();

  return (
    <article
      className="landing-card landing-card-profile theme-card theme-profile"
      data-accent="0"
      {...props}
    >
      <div className="landing-profile-surface theme-profile-surface">
        <span className="landing-profile-avatar">
          <svg
            aria-hidden="true"
            className="landing-profile-avatar-art"
            fill="none"
            viewBox="0 0 48 48"
          >
            <path
              className="landing-profile-avatar-shoulders"
              d="M7 48c1.7-8.4 7.8-13 17-13s15.3 4.6 17 13Z"
            />
            <path
              className="landing-profile-avatar-hair"
              d="M11.4 24.4C11.4 15.8 16.5 9.6 24 9.6s12.6 6.2 12.6 14.8c0 4.8-1.6 8.6-4.6 11.4L30 20.2l-6-3.1-6 3.1-2 15.6c-3-2.8-4.6-6.6-4.6-11.4Z"
            />
            <circle
              className="landing-profile-avatar-face"
              cx="24"
              cy="23"
              r="8.2"
            />
            <path
              className="landing-profile-avatar-fringe"
              d="M15.8 21.2c1-5.4 4.2-8.6 8.2-8.6s7.2 3.2 8.2 8.6c-2.2-2.4-4.8-3.6-8.2-3.6s-6 1.4-8.2 3.6Z"
            />
            <circle
              className="landing-profile-avatar-blush"
              cx="17.8"
              cy="25.7"
              r="1.6"
            />
            <circle
              className="landing-profile-avatar-blush"
              cx="30.2"
              cy="25.7"
              r="1.6"
            />
            <ellipse
              className="landing-profile-avatar-eye"
              cx="20.8"
              cy="23.5"
              rx="1.05"
              ry="1.2"
            />
            <ellipse
              className="landing-profile-avatar-eye"
              cx="27.2"
              cy="23.5"
              rx="1.05"
              ry="1.2"
            />
            <path
              className="landing-profile-avatar-mouth"
              d="M21.8 26.6c1.3 1.2 3.1 1.2 4.4 0"
            />
          </svg>
        </span>
        <span className="landing-profile-meta">
          <span className="landing-profile-name">
            {t("landing.preview.name")}
          </span>
          <p className="landing-profile-desc">
            {t("landing.preview.description")}
          </p>
          <span className="landing-profile-handle">{handle}</span>
        </span>
      </div>
    </article>
  );
}

export function EventCard(props: MockCardProps) {
  const { t } = useTranslation();

  return (
    <article
      className="landing-card landing-card-event theme-card"
      data-accent="1"
      {...props}
    >
      <div className="landing-card-body theme-card-body landing-event-body">
        <span className="landing-event-date">
          <b>{t("landing.preview.eventDay")}</b>
          <em>{t("landing.preview.eventMonth")}</em>
        </span>
        <span className="landing-event-info">
          <span className="landing-event-label">
            {t("landing.preview.eventLabel")}
          </span>
          <b className="landing-event-title">
            {t("landing.preview.eventTitle")}
          </b>
          <em className="landing-event-venue">
            {t("landing.preview.eventVenue")}
          </em>
        </span>
        <span className="landing-event-cta">
          {t("landing.preview.eventCta")}
          <svg
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.6"
            viewBox="0 0 12 12"
          >
            <path d={LINK_ARROW_PATH} />
          </svg>
        </span>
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
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.6"
              viewBox="0 0 16 16"
            >
              <path d="M2.6 4.5h10.8v2a1.5 1.5 0 0 0 0 3v2H2.6v-2a1.5 1.5 0 0 0 0-3v-2Z" />
              <path d="M8 5.6v1.1M8 7.5v1M8 9.4v1" />
            </svg>
          }
          subtitle={t("landing.preview.linkShowsSub")}
          title={t("landing.preview.linkShows")}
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
              <rect height="8" rx="1.8" width="8.4" x="1.8" y="4" />
              <path d="m10.2 7 4-1.9v5.8l-4-1.9" />
            </svg>
          }
          subtitle={t("landing.preview.linkChannelSub")}
          title={t("landing.preview.linkChannel")}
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
              <path d="M3.4 5.4h9.2l.8 7.2H2.6l.8-7.2Z" />
              <path d="M5.4 5.4a2.6 2.6 0 0 1 5.2 0" />
            </svg>
          }
          subtitle={t("landing.preview.linkShopSub")}
          title={t("landing.preview.linkShop")}
        />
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
      <div className="landing-card-body theme-card-body landing-text-body">
        <p className="landing-text-copy">{t("landing.preview.textWidget")}</p>
      </div>
    </article>
  );
}

function SocialLinkCard({
  network,
  ...props
}: MockCardProps & {
  network: "instagram" | "tiktok" | "facebook" | "linkedin";
}) {
  return (
    <article className="landing-card landing-card-social theme-card" {...props}>
      <div className="landing-card-body theme-card-body landing-social-body">
        <span className="landing-social-icon">
          <SocialIcon
            as="span"
            bgColor="transparent"
            borderRadius="0"
            fgColor="currentColor"
            network={network}
            style={{ height: "100%", width: "100%" }}
          />
        </span>
      </div>
    </article>
  );
}

export function SocialInstagramCard(props: MockCardProps) {
  return <SocialLinkCard {...props} network="instagram" />;
}

export function SocialTikTokCard(props: MockCardProps) {
  return <SocialLinkCard {...props} network="tiktok" />;
}

export function SocialFacebookCard(props: MockCardProps) {
  return <SocialLinkCard {...props} network="facebook" />;
}

export function SocialLinkedInCard(props: MockCardProps) {
  return <SocialLinkCard {...props} network="linkedin" />;
}

export function GalleryCard(props: MockCardProps) {
  return (
    <article
      className="landing-card landing-card-gallery theme-card"
      data-accent="3"
      {...props}
    >
      <span className="landing-gallery-slide" />
      <span className="landing-gallery-nav landing-gallery-nav-prev">
        <svg
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          viewBox="0 0 12 12"
        >
          <path d="M7.4 2.4 3.6 6l3.8 3.6" />
        </svg>
      </span>
      <span className="landing-gallery-nav landing-gallery-nav-next">
        <svg
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          viewBox="0 0 12 12"
        >
          <path d="m4.6 2.4 3.8 3.6-3.8 3.6" />
        </svg>
      </span>
      <span className="landing-gallery-dots">
        <i />
        <i />
        <i />
      </span>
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
