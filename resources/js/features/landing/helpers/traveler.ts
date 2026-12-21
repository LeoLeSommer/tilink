import { clamp, type LandingScene, type PageWidgetId } from "./timeline";

export const TRAVELER_SCENES = ["place", "compose", "themes"] as const;

export type TravelerScene = (typeof TRAVELER_SCENES)[number];

export const TRAVELER_LOOKS = ["hero", ...TRAVELER_SCENES] as const;

export type TravelerLook = (typeof TRAVELER_LOOKS)[number];

/** Base size of the fixed traveler before its translate/scale transform. */
export const TRAVELER_BASE_WIDTH = 690;
export const TRAVELER_BASE_HEIGHT = 523.5;

export type TravelerBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/**
 * Window of a scene's progress during which the preview travels from the
 * scene's anchor to the next scene's pinned anchor. The share scene has no
 * preview, so only place and compose have a travel window.
 */
export const TRAVELER_BLENDS = {
  place: [0.66, 1],
  compose: [0.72, 1],
} as const satisfies Partial<Record<LandingScene, readonly [number, number]>>;

export const ARRANGE_LABEL_KEYS: Record<PageWidgetId, string> = {
  text: "landing.preview.textWidget",
  event: "landing.preview.eventLabel",
  links: "landing.preview.linksLabel",
  gallery: "landing.preview.galleryLabel",
  spotify: "landing.preview.musicSource",
  "social-instagram": "landing.preview.socialInstagram",
  "social-tiktok": "landing.preview.socialTiktok",
  "social-facebook": "landing.preview.socialFacebook",
  "social-linkedin": "landing.preview.socialLinkedin",
};

export type TravelerSceneInput = {
  scene: TravelerScene;
  /** Wrapper top reached the viewport top: the scene is current. */
  active: boolean;
  /** Scene progress, 0 to 1. */
  progress: number;
  /** Live anchor box in viewport coordinates. */
  liveBox: TravelerBox;
  /** Anchor box as it would be with the scene stage pinned at the origin. */
  pinnedBox: TravelerBox;
};

export type TravelerPlacement = {
  box: TravelerBox;
  look: TravelerLook;
};

export function isTravelerScene(scene: LandingScene): scene is TravelerScene {
  return scene !== "share";
}

export function smoothstep01(value: number): number {
  const t = clamp(value, 0, 1);

  return t * t * (3 - 2 * t);
}

export function lerpBox(
  from: TravelerBox,
  to: TravelerBox,
  t: number,
): TravelerBox {
  return {
    left: from.left + (to.left - from.left) * t,
    top: from.top + (to.top - from.top) * t,
    width: from.width + (to.width - from.width) * t,
    height: from.height + (to.height - from.height) * t,
  };
}

export function blendProgress(
  progress: number,
  window: readonly [number, number],
): number {
  const [start, end] = window;

  if (end <= start) {
    return progress >= end ? 1 : 0;
  }

  return smoothstep01((progress - start) / (end - start));
}

/**
 * Progress of the hero preview detaching from the hero anchor and settling
 * into the first scene's pinned anchor as the film enters the viewport.
 */
export function heroHandoffProgress(
  placeTop: number,
  viewportHeight: number,
): number {
  if (viewportHeight <= 0) {
    return placeTop <= 0 ? 1 : 0;
  }

  return smoothstep01((viewportHeight - placeTop) / viewportHeight);
}

/**
 * The layout box and look the preview should have for the current scroll
 * state. Before the film it blends from the hero anchor to the place anchor;
 * during the film it holds on the current anchor and blends to the next pinned
 * anchor over the scene's travel window. The look stays on the current scene
 * until the next scene pins, so the theme skin only applies once the preview
 * sits in the theme field. In the last scene it tracks the live anchor so it
 * stays in place and scrolls out with the stage.
 */
export function resolveTravelerPlacement(
  heroBox: TravelerBox,
  heroHandoff: number,
  scenes: readonly TravelerSceneInput[],
): TravelerPlacement | null {
  if (scenes.length === 0) {
    return null;
  }

  let currentIndex = -1;

  scenes.forEach((scene, index) => {
    if (scene.active) {
      currentIndex = index;
    }
  });

  if (currentIndex === -1) {
    return {
      box: lerpBox(heroBox, scenes[0].pinnedBox, smoothstep01(heroHandoff)),
      look: "hero",
    };
  }

  const current = scenes[currentIndex];
  const next = scenes[currentIndex + 1];

  if (!next) {
    return { box: current.liveBox, look: current.scene };
  }

  const window =
    current.scene === "place" || current.scene === "compose"
      ? TRAVELER_BLENDS[current.scene]
      : null;

  if (!window) {
    return { box: current.liveBox, look: current.scene };
  }

  const t = blendProgress(current.progress, window);

  return {
    box: lerpBox(current.liveBox, next.pinnedBox, t),
    look: current.scene,
  };
}

/** Outgoing scene copy leaves before the preview crosses the stage. */
export function copyLeaving(scene: LandingScene, progress: number): boolean {
  if (scene === "place" || scene === "compose") {
    return progress >= TRAVELER_BLENDS[scene][0];
  }

  return false;
}
