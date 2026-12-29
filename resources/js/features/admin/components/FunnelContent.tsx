import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { useTranslation } from "react-i18next";

import {
  FUNNEL_RANGES,
  formatConversion,
  formatCount,
  hasAnyFunnelData,
} from "@/features/admin/helpers";
import type {
  FunnelContentProps,
  FunnelSource,
  RangeDays,
} from "@/features/admin/types";
import { buttonVariants } from "@/shared/components/ui/button";

const FUNNEL_GRID = "sm:grid-cols-[minmax(0,1fr)_6rem_9rem]";
const SOURCE_GRID = "sm:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]";

export default function FunnelContent({
  locale,
  rangeDays,
  steps,
  sources,
}: FunnelContentProps) {
  const { t } = useTranslation();
  const hasData = hasAnyFunnelData(steps, sources);

  return (
    <>
      <div className="flex flex-col gap-2">
        <span
          className="text-sm font-medium text-foreground"
          id="admin-range-label"
        >
          {t("admin.range.label")}
        </span>
        <div
          aria-labelledby="admin-range-label"
          className="flex flex-wrap items-center gap-2"
          role="group"
        >
          {FUNNEL_RANGES.map((days) => (
            <RangeLink active={rangeDays === days} days={days} key={days} />
          ))}
        </div>
      </div>

      <section
        aria-labelledby="admin-funnel-heading"
        className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h2
            className="font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            id="admin-funnel-heading"
          >
            {t("admin.funnel.title")}
          </h2>
          <p className="text-balance text-sm text-muted-foreground">
            {t("admin.funnel.description")}
          </p>
        </div>

        {!hasData ? (
          <div className="mt-6 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
            <p className="text-base font-semibold text-foreground">
              {t("admin.empty.title")}
            </p>
            <p className="max-w-md text-balance text-sm text-muted-foreground">
              {t("admin.empty.description")}
            </p>
          </div>
        ) : (
          <div className="mt-5">
            <div
              aria-hidden="true"
              className={cn(
                "hidden sm:grid sm:items-center sm:gap-4 sm:border-b sm:border-border sm:pb-2.5",
                FUNNEL_GRID,
              )}
            >
              <span className="text-xs font-medium text-muted-foreground">
                {t("admin.funnel.stepColumn")}
              </span>
              <span className="text-right text-xs font-medium text-muted-foreground">
                {t("admin.funnel.countColumn")}
              </span>
              <span className="text-right text-xs font-medium text-muted-foreground">
                {t("admin.funnel.ratioColumn")}
              </span>
            </div>
            <ol className="flex flex-col divide-y divide-border sm:mt-1">
              {steps.map((step, index) => {
                const ratio = formatConversion(
                  step.count,
                  index === 0 ? undefined : steps[index - 1]?.count,
                  locale,
                );

                return (
                  <li
                    className={cn(
                      "flex flex-col gap-1 py-3 sm:grid sm:items-center sm:gap-4 sm:py-3.5",
                      FUNNEL_GRID,
                    )}
                    key={step.key}
                  >
                    <div className="flex items-baseline justify-between gap-4 sm:contents">
                      <span className="text-sm font-medium text-foreground">
                        {t(`admin.funnel.steps.${step.key}`)}
                      </span>
                      <span className="text-lg font-semibold tabular-nums text-foreground sm:text-right">
                        {formatCount(step.count, locale)}
                      </span>
                    </div>
                    <span className="text-sm tabular-nums text-muted-foreground sm:text-right">
                      <span className="text-xs text-muted-foreground sm:sr-only">
                        {t("admin.funnel.ratioMobileLabel")}{" "}
                      </span>
                      {ratio ?? "—"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </section>

      <section
        aria-labelledby="admin-sources-heading"
        className="rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h2
            className="font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            id="admin-sources-heading"
          >
            {t("admin.sources.title")}
          </h2>
          <p className="text-balance text-sm text-muted-foreground">
            {t("admin.sources.description")}
          </p>
        </div>

        {sources.length === 0 ? (
          <div className="mt-5 flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-7 text-center">
            <p className="max-w-lg text-balance text-sm font-medium text-foreground">
              {hasData
                ? t("admin.sources.emptyList")
                : t("admin.sources.emptyAll")}
            </p>
          </div>
        ) : (
          <div className="mt-5">
            <div
              aria-hidden="true"
              className={cn(
                "hidden sm:grid sm:items-center sm:gap-3 sm:border-b sm:border-border sm:pb-2.5",
                SOURCE_GRID,
              )}
            >
              <span className="text-xs font-medium text-muted-foreground">
                {t("admin.sources.sourceColumn")}
              </span>
              <span className="text-right text-xs font-medium text-muted-foreground">
                {t("admin.sources.visitsColumn")}
              </span>
              <span className="text-right text-xs font-medium text-muted-foreground">
                {t("admin.sources.signupsColumn")}
              </span>
              <span className="text-right text-xs font-medium text-muted-foreground">
                {t("admin.sources.trialsColumn")}
              </span>
              <span className="text-right text-xs font-medium text-muted-foreground">
                {t("admin.sources.premiumsColumn")}
              </span>
            </div>
            <ul className="flex flex-col divide-y divide-border sm:mt-1">
              {sources.map((row) => (
                <SourceRowItem key={row.source} locale={locale} row={row} />
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}

function RangeLink({ active, days }: { active: boolean; days: RangeDays }) {
  const { t } = useTranslation();

  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        buttonVariants({
          variant: active ? "default" : "outline",
          size: "default",
        }),
        "h-10 sm:h-9 px-3.5",
        active ? "font-semibold" : "font-medium text-foreground",
      )}
      href={`/admin/funnel?days=${days}`}
    >
      {t(`admin.range.days${days}`)}
    </Link>
  );
}

function SourceRowItem({
  locale,
  row,
}: {
  locale: FunnelContentProps["locale"];
  row: FunnelSource;
}) {
  const { t } = useTranslation();
  const label = row.source === "" ? t("admin.sources.direct") : row.source;
  const metrics = [
    { label: t("admin.sources.visitsColumn"), value: row.visits },
    { label: t("admin.sources.signupsColumn"), value: row.signups },
    { label: t("admin.sources.trialsColumn"), value: row.trials },
    { label: t("admin.sources.premiumsColumn"), value: row.premiums },
  ];

  return (
    <li
      className={cn(
        "flex flex-col gap-3 py-3.5 sm:grid sm:items-center sm:gap-3 sm:py-3",
        SOURCE_GRID,
      )}
    >
      <p
        className="min-w-0 truncate text-sm font-medium text-foreground"
        title={label}
      >
        {label}
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:contents">
        {metrics.map((metric) => (
          <div
            className="flex min-w-0 flex-col gap-0.5 sm:block"
            key={metric.label}
          >
            <span className="text-xs text-muted-foreground sm:sr-only">
              {metric.label}
            </span>
            <span className="block text-sm tabular-nums text-foreground sm:text-right">
              {formatCount(metric.value, locale)}
            </span>
          </div>
        ))}
      </div>
    </li>
  );
}
