export const PREVIEW_TOAST_MS = 5000;

export function previewToastKey(
  themeId: string | null,
  wallpaper: string | null,
): string | null {
  if (themeId === null && wallpaper === null) {
    return null;
  }

  return `${themeId ?? ""}|${wallpaper ?? ""}`;
}

export function isPreviewToastVisible(
  key: string | null,
  dismissedKey: string | null,
): boolean {
  return key !== null && key !== dismissedKey;
}

export type PreviewToastTimer = {
  arm: (key: string) => void;
  cancel: () => void;
};

export function createPreviewToastTimer(
  onExpire: (key: string) => void,
  delayMs = PREVIEW_TOAST_MS,
): PreviewToastTimer {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return {
    arm(key) {
      cancel();
      timer = setTimeout(() => {
        timer = null;
        onExpire(key);
      }, delayMs);
    },
    cancel,
  };
}
