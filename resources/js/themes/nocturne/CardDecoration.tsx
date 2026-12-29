"use client";

import { useEffect, useRef, useState } from "react";

import type { ThemeCardDecorationProps } from "@/themes/themeUiTypes";

import { cornerSwash } from "./cardSwirls";

type CardSize = { w: number; h: number };

export default function NocturneCardDecoration({
  accentIndex,
}: ThemeCardDecorationProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<CardSize | null>(null);

  useEffect(() => {
    const node = ref.current;
    const card = node?.closest<HTMLElement>(".theme-card");

    if (!node || !card) {
      return;
    }

    const measure = () => {
      const target = node.closest<HTMLElement>(".theme-card");

      if (!target) {
        return;
      }

      const w = Math.round(target.offsetWidth);
      const h = Math.round(target.offsetHeight);

      setSize((current) =>
        current && current.w === w && current.h === h
          ? current
          : w > 0 && h > 0
            ? { w, h }
            : null,
      );
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);

      return () => window.removeEventListener("resize", measure);
    }

    const observer = new ResizeObserver(measure);

    observer.observe(card);

    return () => observer.disconnect();
  }, []);

  const svg = size !== null ? cornerSwash(size.w, size.h, accentIndex % 6) : "";

  return (
    <span
      aria-hidden
      className="theme-nocturne-card-deco"
      ref={ref}
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}
