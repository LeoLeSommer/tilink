"use client";

import type { FilmStep } from "../helpers/film";

export default function FilmCanvas({ step }: { step: FilmStep }) {
  return (
    <div
      aria-hidden="true"
      className="landing-film-canvas"
      data-film-canvas={step}
    >
      {Array.from({ length: 8 }, (_, index) => (
        <span className="landing-film-canvas-cell" key={index} />
      ))}
    </div>
  );
}
