"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  applyAccessibilityPreferences,
  DEFAULT_A11Y_PREFERENCES,
  loadAccessibilityPreferences,
  saveAccessibilityPreferences,
  type AccessibilityPreferences,
} from "@/shared/a11y/preferences";

export type AccessibilityContextValue = {
  preferences: AccessibilityPreferences;
  setTextScale: (textScale: AccessibilityPreferences["textScale"]) => void;
  setHighContrast: (highContrast: boolean) => void;
  setMotion: (motion: AccessibilityPreferences["motion"]) => void;
  reset: () => void;
};

export const AccessibilityContext =
  createContext<AccessibilityContextValue | null>(null);

export default function AccessibilityProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(
    DEFAULT_A11Y_PREFERENCES,
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = loadAccessibilityPreferences();

    setPreferences(stored);
    applyAccessibilityPreferences(stored);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) {
      return;
    }

    applyAccessibilityPreferences(preferences);
    saveAccessibilityPreferences(preferences);
  }, [loaded, preferences]);

  const setTextScale = useCallback(
    (textScale: AccessibilityPreferences["textScale"]) => {
      setPreferences((current) => ({ ...current, textScale }));
    },
    [],
  );

  const setHighContrast = useCallback((highContrast: boolean) => {
    setPreferences((current) => ({ ...current, highContrast }));
  }, []);

  const setMotion = useCallback(
    (motion: AccessibilityPreferences["motion"]) => {
      setPreferences((current) => ({ ...current, motion }));
    },
    [],
  );

  const reset = useCallback(() => {
    setPreferences(DEFAULT_A11Y_PREFERENCES);
  }, []);

  const value = useMemo(
    () => ({ preferences, setTextScale, setHighContrast, setMotion, reset }),
    [preferences, reset, setHighContrast, setMotion, setTextScale],
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const context = useContext(AccessibilityContext);

  if (!context) {
    throw new Error(
      "useAccessibility must be used within AccessibilityProvider",
    );
  }

  return context;
}
