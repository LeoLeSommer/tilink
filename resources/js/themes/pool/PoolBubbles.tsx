"use client";

import type { CSSProperties } from "react";

import { createBubbles } from "./bubbles";

export type PoolBubblesProps = {
  count: number;
  seed?: number;
  accent?: string;
  className?: string;
};

export default function PoolBubbles({
  count,
  seed = 0,
  accent,
  className,
}: PoolBubblesProps) {
  const bubbles = createBubbles(count, seed);
  const layerStyle = accent
    ? ({ "--card-accent": accent } as CSSProperties)
    : undefined;

  return (
    <span
      aria-hidden
      className={`theme-pool-bubbles${className ? ` ${className}` : ""}`}
      style={layerStyle}
    >
      {bubbles.map((bubble, index) => (
        <span
          className="theme-pool-bubble"
          key={index}
          style={
            {
              left: `${bubble.left}%`,
              width: `${bubble.size}px`,
              height: `${bubble.size}px`,
              "--pool-bubble-opacity": String(bubble.opacity),
              "--pool-bubble-size": `${bubble.size}px`,
              "--pool-bubble-duration": `${bubble.duration}s`,
              "--pool-bubble-delay": `${bubble.delay}s`,
              "--pool-bubble-drift": `${bubble.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
