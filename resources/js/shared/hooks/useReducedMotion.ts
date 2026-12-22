"use client";

import { useSyncExternalStore } from "react";

import {
  A11Y_CHANGE_EVENT,
  isUserMotionReduced,
} from "@/shared/a11y/preferences";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const mediaQuery = window.matchMedia(QUERY);
  const root = document.documentElement;
  const observer =
    typeof MutationObserver === "function"
      ? new MutationObserver(onChange)
      : null;

  mediaQuery.addEventListener("change", onChange);
  window.addEventListener(A11Y_CHANGE_EVENT, onChange);
  observer?.observe(root, {
    attributes: true,
    attributeFilter: ["data-a11y-motion"],
  });

  return () => {
    mediaQuery.removeEventListener("change", onChange);
    window.removeEventListener(A11Y_CHANGE_EVENT, onChange);
    observer?.disconnect();
  };
}

function getSnapshot(): boolean {
  if (isUserMotionReduced()) {
    return true;
  }

  return window.matchMedia(QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

export default function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
