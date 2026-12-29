"use client";

import { useTranslation } from "react-i18next";

export default function MadeWithBadge() {
  const { t } = useTranslation();

  return (
    <div className="chrome-neutral pointer-events-auto inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-border bg-card text-xs font-medium text-card-foreground shadow-sm">
      <a
        className="rounded-l-full px-2.5 py-1.5 transition-colors hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        href="/"
      >
        {t("footer.madeWith")}
      </a>
      <span aria-hidden="true" className="h-3 w-px bg-border" />
      <a
        className="rounded-r-full px-2.5 py-1.5 transition-colors hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
        href="/login"
      >
        {t("footer.createYours")}
      </a>
    </div>
  );
}
