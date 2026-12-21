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
      strokeWidth="1.8"
      viewBox="0 0 16 16"
    >
      <path d={CHECK_PATH} />
    </svg>
  );
}

export function LandingScript({ children }: { children: ReactNode }) {
  return <span className="landing-script">{children}</span>;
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
          strokeWidth="2"
          viewBox="0 0 16 16"
        >
          <path d={ARROW_PATH} />
        </svg>
      ) : null}
    </Link>
  );
}
