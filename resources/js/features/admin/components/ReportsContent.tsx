"use client";

import { Link, router, usePage } from "@inertiajs/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { formatReportDate } from "@/features/admin/helpers";
import type {
  AbuseReportRow,
  ReportsContentProps,
} from "@/features/admin/types";
import { Button } from "@/shared/components/ui/button";

export default function ReportsContent({
  locale,
  reports,
}: ReportsContentProps) {
  const { t } = useTranslation();
  const page = usePage();
  const csrfToken =
    (page.props as { csrfToken?: string } | undefined)?.csrfToken ?? "";
  const [pending, setPending] = useState<string | null>(null);

  const submit = (key: string, url: string) => {
    if (pending !== null) {
      return;
    }

    setPending(key);
    router.post(
      url,
      {},
      {
        preserveScroll: true,
        onFinish: () => setPending(null),
      },
    );
  };

  return (
    <section
      aria-labelledby="admin-reports-heading"
      className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2
          className="font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl"
          id="admin-reports-heading"
        >
          {t("admin.reports.title")}
        </h2>
        <p className="text-balance text-sm text-muted-foreground">
          {t("admin.reports.description")}
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
          <p className="text-base font-semibold text-foreground">
            {t("admin.reports.emptyTitle")}
          </p>
          <p className="max-w-md text-balance text-sm text-muted-foreground">
            {t("admin.reports.emptyDescription")}
          </p>
        </div>
      ) : (
        <ul className="mt-5 flex flex-col gap-4">
          {reports.map((report) => (
            <ReportCard
              csrfToken={csrfToken}
              key={report.id}
              locale={locale}
              onSubmit={submit}
              pending={pending}
              report={report}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function ReportCard({
  csrfToken,
  locale,
  onSubmit,
  pending,
  report,
}: {
  csrfToken: string;
  locale: ReportsContentProps["locale"];
  onSubmit: (key: string, url: string) => void;
  pending: string | null;
  report: AbuseReportRow;
}) {
  const { t } = useTranslation();
  const suspendKey = `${report.id}:suspend`;
  const dismissKey = `${report.id}:dismiss`;
  const isSuspending = pending === suspendKey;
  const isDismissing = pending === dismissKey;
  const busy = pending !== null;
  const suspendUrl = `/admin/reports/${report.id}/suspend`;
  const dismissUrl = `/admin/reports/${report.id}/dismiss`;

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-border bg-background/40 p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            className="inline-flex min-h-6 items-center break-all rounded-sm text-sm font-semibold text-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
            href={`/${report.pageSlug}`}
          >
            /{report.pageSlug}
          </Link>
          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {t(`report.reasons.${report.reason}`)}
          </span>
          {report.pageSuspended ? (
            <span className="inline-flex items-center rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">
              {t("admin.reports.suspended")}
            </span>
          ) : null}
        </div>
        <time
          className="text-xs text-muted-foreground sm:shrink-0 sm:text-right"
          dateTime={report.createdAt}
        >
          <span className="sr-only">{t("admin.reports.reportedAt")} </span>
          {formatReportDate(report.createdAt, locale)}
        </time>
      </div>

      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground">
        {report.details}
      </p>

      {report.reporterEmail ? (
        <p className="text-xs break-all text-muted-foreground">
          {t("admin.reports.reporterEmail")}{" "}
          <a
            className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
            href={`mailto:${report.reporterEmail}`}
          >
            {report.reporterEmail}
          </a>
        </p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
        <form
          action={dismissUrl}
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(dismissKey, dismissUrl);
          }}
        >
          <input name="_token" type="hidden" value={csrfToken} />
          <Button
            className="h-10 w-full sm:h-9 sm:w-auto"
            disabled={busy}
            type="submit"
            variant="outline"
          >
            {isDismissing
              ? t("admin.reports.dismissPending")
              : t("admin.reports.dismiss")}
          </Button>
        </form>
        <form
          action={suspendUrl}
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(suspendKey, suspendUrl);
          }}
        >
          <input name="_token" type="hidden" value={csrfToken} />
          <Button
            className="h-10 w-full bg-destructive text-background hover:bg-destructive/90 sm:h-9 sm:w-auto"
            disabled={busy}
            type="submit"
          >
            {isSuspending
              ? t("admin.reports.suspendPending")
              : t("admin.reports.suspend")}
          </Button>
        </form>
      </div>
    </li>
  );
}
