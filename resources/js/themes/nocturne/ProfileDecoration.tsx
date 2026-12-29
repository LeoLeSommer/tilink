"use client";

import { profileSpraySvg, profileWing } from "./cardSwirls";

export default function NocturneProfileDecoration() {
  return (
    <span aria-hidden className="theme-nocturne-profile-deco">
      <span
        className="theme-nocturne-profile-spray theme-nocturne-profile-spray-left"
        dangerouslySetInnerHTML={{ __html: profileSpraySvg("left") }}
      />
      <span
        className="theme-nocturne-profile-spray theme-nocturne-profile-spray-right"
        dangerouslySetInnerHTML={{ __html: profileSpraySvg("right") }}
      />
      <span
        className="theme-nocturne-profile-wing"
        dangerouslySetInnerHTML={{ __html: profileWing(360, 360) }}
      />
    </span>
  );
}
