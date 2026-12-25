"use client";

import type { CSSProperties } from "react";

import type { ThemeSceneProps } from "@/themes/themeUiTypes";

import { sakuraPetals } from "./petals";

export default function SakuraForeground({ compact }: ThemeSceneProps) {
  const petals = sakuraPetals(compact);

  return (
    <span aria-hidden className="theme-sakura-petals">
      {petals.map((petal, index) => (
        <span
          className="theme-sakura-petal"
          key={index}
          style={
            {
              "--t": petal.top,
              "--w": petal.width,
              "--dur": petal.duration,
              "--delay": petal.delay,
              "--drift": petal.drift,
              "--c": petal.color,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
