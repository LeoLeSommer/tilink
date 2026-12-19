"use client";

import {
  GalleryCard,
  LinksCard,
  MusicCard,
  ProfileCard,
  TextCard,
} from "./PreviewMockWidgets";

export type PreviewMockPageProps = {
  backgroundOnly: boolean;
};

export default function PreviewMockPage({
  backgroundOnly,
}: PreviewMockPageProps) {
  return (
    <div
      aria-hidden="true"
      className={`landing-preview-grid${
        backgroundOnly ? " landing-preview-grid-hidden" : ""
      }`}
    >
      <ProfileCard />
      <TextCard />
      <LinksCard />
      <MusicCard />
      <GalleryCard />
    </div>
  );
}
