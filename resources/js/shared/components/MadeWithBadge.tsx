"use client";

import { useTranslation } from "react-i18next";

export type MadeWithBadgeProps = {
  inert?: boolean;
};

export default function MadeWithBadge({ inert = false }: MadeWithBadgeProps) {
  const { t } = useTranslation();

  return (
    <footer
      aria-hidden={inert ? true : undefined}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-10 flex justify-center px-3"
      inert={inert ? true : undefined}
    >
      <div className="chrome-neutral pointer-events-auto inline-flex items-center whitespace-nowrap rounded-full border border-border bg-card text-xs font-medium text-card-foreground shadow-sm">
        <a
          className="rounded-l-full px-2.5 py-1.5 transition-colors hover:text-muted-foreground"
          href="/"
        >
          {t("footer.madeWith")}
        </a>
        <span aria-hidden="true" className="h-3 w-px bg-border" />
        <a
          className="rounded-r-full px-2.5 py-1.5 transition-colors hover:text-muted-foreground"
          href="/login"
        >
          {t("footer.createYours")}
        </a>
      </div>
    </footer>
  );
}
