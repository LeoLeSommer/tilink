"use client";

import { useTranslation } from "react-i18next";

import { usePageDocument } from "@/shared/page/PageDocumentProvider";
import { canRetryExplicitly } from "@/shared/page/savePolicy";

export default function SaveIndicator() {
  const { saveState, retry } = usePageDocument();
  const { t } = useTranslation();
  const retryable = canRetryExplicitly(saveState);
  const message = t(`page.${saveState}`);

  return (
    <>
      <div
        aria-atomic="true"
        aria-live="polite"
        className="sr-only"
        role="status"
      >
        {message}
      </div>

      {saveState === "saved" ? null : (
        <div className="fixed bottom-4 left-4 z-50 flex max-w-[min(28rem,calc(100vw-2rem))] items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground shadow-lg">
          <span className="min-w-0">{message}</span>

          {retryable || saveState === "conflict" ? (
            <button
              className="shrink-0 font-medium text-foreground underline underline-offset-4"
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
      )}
    </>
  );
}
