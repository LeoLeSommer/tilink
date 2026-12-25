"use client";

import { Upload, UserRound } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  getProfileInitials,
  type ProfileData,
} from "@/features/home/helpers/profile";
import ThemeProfileDecoration from "@/shared/components/theme/ThemeProfileDecoration";
import useMediaUrl from "@/shared/hooks/useMediaUrl";

const DESCRIPTION_MIN_HEIGHT = 20;
const DESCRIPTION_MAX_HEIGHT = 80;
const AVATAR_CONTENT_SIZE = 104;

export type ProfileCardProps = {
  profile: ProfileData;
  editing: boolean;
  onChange: (profile: ProfileData) => void;
  onPickAvatar: () => void;
};

export default function ProfileCard({
  profile,
  editing,
  onChange,
  onPickAvatar,
}: ProfileCardProps) {
  const { t } = useTranslation();
  const { url: avatarUrl } = useMediaUrl(profile.avatar?.uri);
  const [failedAvatarUri, setFailedAvatarUri] = useState<string | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const avatarImage = profile.avatar;
  const avatarUri = avatarImage?.uri ?? "";
  const showAvatar =
    avatarImage !== undefined &&
    avatarUrl !== "" &&
    failedAvatarUri !== avatarUri;
  const avatarAspectRatio =
    avatarImage?.aspectRatio !== undefined && avatarImage.aspectRatio > 0
      ? avatarImage.aspectRatio
      : 1;
  const avatarWidth =
    avatarAspectRatio >= 1
      ? AVATAR_CONTENT_SIZE * avatarAspectRatio
      : AVATAR_CONTENT_SIZE;
  const avatarHeight =
    avatarAspectRatio >= 1
      ? AVATAR_CONTENT_SIZE
      : AVATAR_CONTENT_SIZE / avatarAspectRatio;
  const initials = getProfileInitials(profile.name);
  const trimmedName = profile.name.trim();
  const isEmptyName = trimmedName === "";
  const isEmptyDescription = profile.description === "";
  const profileName = isEmptyName
    ? t("home.profileNamePlaceholder")
    : trimmedName;

  const resizeDescription = useCallback(() => {
    const element = descriptionRef.current;

    if (!element) {
      return;
    }

    element.style.height = "auto";
    element.style.height = `${Math.min(
      Math.max(element.scrollHeight, DESCRIPTION_MIN_HEIGHT),
      DESCRIPTION_MAX_HEIGHT,
    )}px`;
  }, []);

  useEffect(() => {
    resizeDescription();
  }, [profile.description, resizeDescription]);

  const avatarVisual =
    showAvatar && avatarImage ? (
      <img
        alt=""
        className="absolute"
        onError={() => setFailedAvatarUri(avatarUri)}
        src={avatarUrl}
        style={{
          left: (AVATAR_CONTENT_SIZE - avatarWidth) / 2,
          top: (AVATAR_CONTENT_SIZE - avatarHeight) / 2,
          width: avatarWidth,
          height: avatarHeight,
          transform: `translate(${avatarImage.offsetX * AVATAR_CONTENT_SIZE}px, ${avatarImage.offsetY * AVATAR_CONTENT_SIZE}px) scale(${avatarImage.scale})`,
        }}
      />
    ) : initials !== "" ? (
      <span className="text-3xl font-bold text-primary-foreground">
        {initials}
      </span>
    ) : (
      <UserRound
        className="size-11 text-primary-foreground"
        strokeWidth={1.8}
      />
    );

  return (
    <div className="relative w-full">
      <div className="theme-profile aspect-square w-full rounded-3xl bg-card shadow-md">
        <div className="theme-profile-surface relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-surface">
          <ThemeProfileDecoration />
          <div className="relative flex flex-1 flex-col items-center justify-center gap-5 px-6">
            {editing ? (
              <button
                aria-label={t("home.profileAvatarAction")}
                className="group/avatar relative cursor-pointer rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                onClick={onPickAvatar}
                type="button"
              >
                <div className="theme-avatar relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary shadow-md">
                  {avatarVisual}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover/avatar:bg-black/35"
                  >
                    <Upload
                      className="size-7 text-white opacity-0 transition-opacity duration-200 group-hover/avatar:opacity-100"
                      strokeWidth={1.8}
                    />
                  </span>
                </div>
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-0 top-0 z-10 flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md"
                >
                  <Upload className="size-4" />
                </span>
              </button>
            ) : (
              <div
                aria-label={
                  trimmedName !== ""
                    ? t("home.profileAvatarLabelNamed", { name: trimmedName })
                    : t("home.profileAvatarLabel")
                }
                className="theme-avatar relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary shadow-md"
                role="img"
              >
                {avatarVisual}
              </div>
            )}

            <div className="flex w-full flex-col items-center gap-2">
              {editing ? (
                <input
                  aria-label={t("home.profileNameLabel")}
                  className="w-full rounded-md bg-transparent p-0 text-center text-xl font-bold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  onChange={(event) =>
                    onChange({ ...profile, name: event.target.value })
                  }
                  placeholder={t("home.profileNamePlaceholder")}
                  type="text"
                  value={profile.name}
                />
              ) : (
                <h1
                  className={`w-full truncate text-center text-xl font-bold ${
                    isEmptyName ? "text-muted-foreground" : "text-foreground"
                  }`}
                >
                  {profileName}
                </h1>
              )}

              <span className="h-1 w-8 rounded-full bg-primary/30" />

              {editing ? (
                <textarea
                  ref={descriptionRef}
                  aria-label={t("home.profileDescriptionLabel")}
                  className="w-full resize-none overflow-y-auto rounded-md bg-transparent p-0 text-center text-sm leading-5 text-muted-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  onChange={(event) =>
                    onChange({
                      ...profile,
                      description: event.target.value,
                    })
                  }
                  placeholder={t("home.profileDescriptionPlaceholder")}
                  rows={1}
                  style={{
                    minHeight: DESCRIPTION_MIN_HEIGHT,
                    maxHeight: DESCRIPTION_MAX_HEIGHT,
                  }}
                  value={profile.description}
                />
              ) : (
                <p className="line-clamp-4 w-full text-center text-sm leading-5 text-muted-foreground">
                  {isEmptyDescription
                    ? t("home.profileDescriptionPlaceholder")
                    : profile.description}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
