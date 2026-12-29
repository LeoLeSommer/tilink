"use client";

import { Link } from "@inertiajs/react";
import { Flag } from "lucide-react";
import { useTranslation } from "react-i18next";

import MadeWithBadge from "@/shared/components/MadeWithBadge";

export type PublicPageFooterProps = {
  branded: boolean;
  inert?: boolean;
  slug: string;
};

export default function PublicPageFooter({
  branded,
  inert = false,
  slug,
}: PublicPageFooterProps) {
  const { t } = useTranslation();

  return (
    <footer
      aria-hidden={inert ? true : undefined}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-10 flex justify-center px-3"
      inert={inert ? true : undefined}
    >
      <div className="flex flex-nowrap items-center gap-2 whitespace-nowrap">
        {branded ? <MadeWithBadge /> : null}
        <Link
          className="chrome-neutral pointer-events-auto inline-flex min-h-6 shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          href={`/report/${slug}`}
        >
          <Flag aria-hidden="true" className="size-3.5" />
          {t("report.linkLabel")}
        </Link>
      </div>
    </footer>
  );
}
