"use client";

import { Link } from "@inertiajs/react";
import type { ReactNode } from "react";

const CHECK_PATH = "M2.4 7.3 5.4 10.2 11.8 3.6";
const ARROW_PATH = "M3 8h10M8.6 3.6 13 8l-4.4 4.4";

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.6"
      viewBox="0 0 16 16"
    >
      <path d={CHECK_PATH} />
    </svg>
  );
}

export function LandingButton({
  arrow = false,
  children,
  className,
  compact = false,
  href,
  variant = "primary",
}: {
  arrow?: boolean;
  children: ReactNode;
  className?: string;
  compact?: boolean;
  href: string;
  variant?: "primary" | "ghost";
}) {
  const classes = [
    "landing-btn",
    `landing-btn-${variant}`,
    compact ? "landing-btn-compact" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Link className={classes} href={href}>
      {children}
      {arrow ? (
        <svg
          aria-hidden="true"
          className="landing-btn-arrow"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          viewBox="0 0 16 16"
        >
          <path d={ARROW_PATH} />
        </svg>
      ) : null}
    </Link>
  );
}

export function LandingDoodle({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={["landing-doodle", className ?? ""].filter(Boolean).join(" ")}
      fill="none"
      viewBox="0 0 320 12"
    >
      <path
        d="M3 8.5C48 3 96 3 142 6.2c46 3.2 92-2.4 132-1.2 18 .5 32 2 42 3.4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.4"
      />
      <path
        d="M36 11c52-2.6 105-2.1 158-.4"
        opacity=".45"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function LandingEyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="landing-section-tag">
      <i aria-hidden="true" className="landing-section-tag-dot" />
      {children}
    </span>
  );
}

export function LandingScript({ children }: { children: ReactNode }) {
  return <span className="landing-script">{children}</span>;
}

export function LandingSticker({
  check = false,
  children,
  className,
}: {
  check?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={["landing-sticker", className ?? ""].filter(Boolean).join(" ")}
    >
      {check ? <CheckIcon className="landing-sticker-check" /> : null}
      {children}
    </span>
  );
}

export function LandingTape({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={["landing-tape", className ?? ""].filter(Boolean).join(" ")}
    />
  );
}

export function LandingSectionHeading({
  description,
  eyebrow,
  id,
  title,
}: {
  description?: string;
  eyebrow?: string;
  id: string;
  title: string;
}) {
  return (
    <header className="landing-section-head">
      {eyebrow ? <LandingEyebrow>{eyebrow}</LandingEyebrow> : null}
      <h2 className="landing-section-title" id={id}>
        {title}
      </h2>
      {description ? (
        <p className="landing-section-desc">{description}</p>
      ) : null}
    </header>
  );
}
