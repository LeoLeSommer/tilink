import { useEffect, useState } from "react";

import type { ThemeId } from "./themeTokens";
import type { ThemeUi } from "./themeUiTypes";

type ThemeUiModule = { default: ThemeUi };

export const THEME_UI_LOADERS: Record<ThemeId, () => Promise<ThemeUiModule>> = {
  basic: () => import("./basic/ui"),
  dots: () => import("./dots/ui"),
  stripes: () => import("./stripes/ui"),
  cracks: () => import("./cracks/ui"),
  "pop-punk": () => import("./pop-punk/ui"),
  hippie: () => import("./hippie/ui"),
  aquarelle: () => import("./aquarelle/ui"),
  pool: () => import("./pool/ui"),
  cloud: () => import("./cloud/ui"),
  beach: () => import("./beach/ui"),
  sakura: () => import("./sakura/ui"),
  nocturne: () => import("./nocturne/ui"),
};

const cache = new Map<ThemeId, ThemeUi>();
const pending = new Map<ThemeId, Promise<ThemeUi>>();

export function loadThemeUi(themeId: ThemeId): Promise<ThemeUi> {
  const cached = cache.get(themeId);

  if (cached) {
    return Promise.resolve(cached);
  }

  const request = pending.get(themeId);

  if (request) {
    return request;
  }

  const next = THEME_UI_LOADERS[themeId]()
    .then((module) => {
      cache.set(themeId, module.default);

      return module.default;
    })
    .finally(() => {
      pending.delete(themeId);
    });

  pending.set(themeId, next);

  return next;
}

export function preloadThemeUi(themeId: ThemeId): void {
  void loadThemeUi(themeId).catch(() => {
    // A failed chunk load leaves the theme without its optional UI.
  });
}

export function preloadThemeUis(): void {
  for (const themeId of Object.keys(THEME_UI_LOADERS) as ThemeId[]) {
    preloadThemeUi(themeId);
  }
}

export function useThemeUi(themeId: ThemeId): ThemeUi | null {
  const [, setVersion] = useState(0);
  const ui = cache.get(themeId) ?? null;

  useEffect(() => {
    if (ui) {
      return;
    }

    let active = true;

    void loadThemeUi(themeId)
      .then(() => {
        if (active) {
          setVersion((version) => version + 1);
        }
      })
      .catch(() => {
        // Keep the slot empty when the chunk cannot be loaded.
      });

    return () => {
      active = false;
    };
  }, [themeId, ui]);

  return ui;
}
