export const A11Y_STORAGE_KEY = "tilink:a11y";
export const A11Y_CHANGE_EVENT = "tilink:a11y-change";

export type TextScale = "normal" | "large" | "xlarge";
export type MotionPreference = "system" | "reduce";

export type AccessibilityPreferences = {
  textScale: TextScale;
  highContrast: boolean;
  motion: MotionPreference;
};

export const DEFAULT_A11Y_PREFERENCES: AccessibilityPreferences = {
  textScale: "normal",
  highContrast: false,
  motion: "system",
};

type LocalStorageLike = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

function isTextScale(value: unknown): value is TextScale {
  return value === "normal" || value === "large" || value === "xlarge";
}

function isMotionPreference(value: unknown): value is MotionPreference {
  return value === "system" || value === "reduce";
}

export function parseAccessibilityPreferences(
  raw: string | null,
): AccessibilityPreferences {
  if (!raw) {
    return DEFAULT_A11Y_PREFERENCES;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;

    return {
      textScale: isTextScale(parsed.textScale)
        ? parsed.textScale
        : DEFAULT_A11Y_PREFERENCES.textScale,
      highContrast:
        typeof parsed.highContrast === "boolean"
          ? parsed.highContrast
          : DEFAULT_A11Y_PREFERENCES.highContrast,
      motion: isMotionPreference(parsed.motion)
        ? parsed.motion
        : DEFAULT_A11Y_PREFERENCES.motion,
    };
  } catch {
    return DEFAULT_A11Y_PREFERENCES;
  }
}

export function loadAccessibilityPreferences(): AccessibilityPreferences {
  const storage = getLocalStorage();

  if (!storage) {
    return DEFAULT_A11Y_PREFERENCES;
  }

  try {
    return parseAccessibilityPreferences(storage.getItem(A11Y_STORAGE_KEY));
  } catch {
    return DEFAULT_A11Y_PREFERENCES;
  }
}

export function saveAccessibilityPreferences(
  preferences: AccessibilityPreferences,
): void {
  const storage = getLocalStorage();

  if (!storage) {
    return;
  }

  try {
    storage.setItem(A11Y_STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Best effort: quota or private-mode failures must not break the UI.
  }
}

export function applyAccessibilityPreferences(
  preferences: AccessibilityPreferences,
  root: Element | null = typeof document === "undefined"
    ? null
    : document.documentElement,
): void {
  if (!root) {
    return;
  }

  root.setAttribute("data-a11y-text", preferences.textScale);
  root.setAttribute(
    "data-a11y-contrast",
    preferences.highContrast ? "high" : "normal",
  );
  root.setAttribute("data-a11y-motion", preferences.motion);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(A11Y_CHANGE_EVENT));
  }
}

export function isUserMotionReduced(
  root: Element | null = typeof document === "undefined"
    ? null
    : document.documentElement,
): boolean {
  return root?.getAttribute("data-a11y-motion") === "reduce";
}

function getLocalStorage(): LocalStorageLike | null {
  return (
    (globalThis as { localStorage?: LocalStorageLike }).localStorage ?? null
  );
}
