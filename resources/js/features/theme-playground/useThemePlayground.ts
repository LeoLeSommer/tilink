"use client";

import { useState } from "react";

import { isTintHue, type ThemeMode, type TintId } from "@/themes/themeTokens";

import {
  INITIAL_DEMO_STATE,
  resolveDemoState,
  type DemoThemeId,
  type DemoThemeState,
  type ResolvedDemoTheme,
} from "./helpers/demoThemes";

export type ThemePlaygroundActions = {
  selectTheme: (themeId: DemoThemeId) => void;
  selectTint: (tintId: TintId) => void;
  selectHue: (hue: number) => void;
  selectMode: (mode: ThemeMode) => void;
  toggleBackground: () => void;
};

export type ThemePlayground = {
  state: DemoThemeState;
  resolved: ResolvedDemoTheme;
  actions: ThemePlaygroundActions;
};

export default function useThemePlayground(): ThemePlayground {
  const [state, setState] = useState<DemoThemeState>(INITIAL_DEMO_STATE);
  const resolved = resolveDemoState(state);

  const actions: ThemePlaygroundActions = {
    selectTheme: (themeId) => {
      setState((current) => ({ ...current, themeId }));
    },
    selectTint: (tintId) => {
      setState((current) => ({
        ...current,
        tintId,
        tintTouched: true,
        hue: null,
      }));
    },
    selectHue: (hue) => {
      if (!isTintHue(hue)) {
        return;
      }

      setState((current) => ({ ...current, hue, tintTouched: true }));
    },
    selectMode: (mode) => {
      setState((current) => ({ ...current, mode }));
    },
    toggleBackground: () => {
      setState((current) => ({
        ...current,
        backgroundOnly: !current.backgroundOnly,
      }));
    },
  };

  return { state, resolved, actions };
}
