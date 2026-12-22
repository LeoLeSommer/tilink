"use client";

import { useTranslation } from "react-i18next";

import { usePageDocument } from "@/shared/page/PageDocumentProvider";
import { canRetryExplicitly } from "@/shared/page/savePolicy";

export default function SaveIndicator() {
  const { saveState, saveError, retry } = usePageDocument();
  const { t } = useTranslation();

  if (saveState === "saved") {
    return null;
  }

  const retryable = canRetryExplicitly(saveState);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 left-4 z-50 flex max-w-[min(28rem,calc(100vw-2rem))] items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground shadow-lg"
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span>{t(`page.${saveState}`)}</span>
        {saveError ? (
          <span className="truncate" title={saveError}>
            {saveError}
          </span>
        ) : null}
      </span>

      {retryable || saveState === "conflict" ? (
        <button
          className="shrink-0 rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          onClick={
            retryable
              ? retry
              : () => {
                  window.location.reload();
                }
          }
          type="button"
        >
          {t(retryable ? "page.retry" : "page.reload")}
        </button>
      ) : null}
    </div>
  );
}
