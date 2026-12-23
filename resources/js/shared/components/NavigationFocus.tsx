"use client";

import { router } from "@inertiajs/react";
import { useEffect } from "react";

export default function NavigationFocus() {
  useEffect(() => {
    const unsubscribe = router.on("navigate", () => {
      window.requestAnimationFrame(() => {
        const main = document.querySelector<HTMLElement>("main");

        if (!main) {
          return;
        }

        const active = document.activeElement;

        if (
          active instanceof HTMLElement &&
          active !== document.body &&
          main.contains(active)
        ) {
          return;
        }

        main.focus({ preventScroll: true });
      });
    });

    return unsubscribe;
  }, []);

  return null;
}
