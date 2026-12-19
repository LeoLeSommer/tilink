"use client";

import { Link } from "@inertiajs/react";
import { useTranslation } from "react-i18next";

import type { ShowcasePage } from "../types";
import { LandingSectionHeading } from "./chrome";

export default function ShowcaseSection({
  showcase,
}: {
  showcase: ShowcasePage[];
}) {
  const { t } = useTranslation();

  if (showcase.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="landing-showcase-title"
      className="landing-section landing-showcase"
      data-landing-showcase="true"
    >
      <div className="landing-shell">
        <LandingSectionHeading
          id="landing-showcase-title"
          title={t("landing.showcase.title")}
        />
        <ul className="landing-showcase-grid">
          {showcase.map((page) => {
            const name = page.name.trim() || page.slug;
            const description = page.description.trim();

            return (
              <li key={page.slug}>
                <Link className="landing-showcase-card" href={`/${page.slug}`}>
                  <span aria-hidden="true" className="landing-showcase-art">
                    <i className="landing-showcase-art-tile" />
                    <i className="landing-showcase-art-tile" />
                    <i className="landing-showcase-art-tile" />
                  </span>
                  <span className="landing-showcase-name">{name}</span>
                  {description ? (
                    <span className="landing-showcase-desc">{description}</span>
                  ) : null}
                  <span className="landing-showcase-handle">/{page.slug}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
