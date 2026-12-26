"use client";

import { Link } from "@inertiajs/react";
import { BarChart3, ChevronRight, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  cardLabel,
  countryName,
  fetchStats,
  formatCount,
  STATS_RANGES,
  type StatsData,
  type StatsRange,
} from "@/features/home/helpers/stats";
import type { SupportedLanguage } from "@/i18n";
import ButtonGroup from "@/shared/components/ButtonGroup";
import { Button } from "@/shared/components/ui/button";
import usePremium from "@/shared/hooks/usePremium";
import { usePageDocument } from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

export type StatsContentProps = {
  data: StatsData;
  document: PageDocument;
  locale: SupportedLanguage;
};

type StatsStatus = "idle" | "loading" | "error" | "ready";

type StatsListProps = {
  title: string;
  items: { key: string; label: string; count: number }[];
  locale: SupportedLanguage;
  emptyLabel: string;
};

function StatsList({ title, items, locale, emptyLabel }: StatsListProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-xs font-semibold text-foreground">{title}</h3>

      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">{emptyLabel}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li
              className="flex items-center justify-between gap-2 text-xs"
              data-slot="stats-list-item"
              key={item.key}
            >
              <span className="min-w-0 truncate text-foreground">
                {item.label}
              </span>
              <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
                {formatCount(item.count, locale)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StatsContent({ data, document, locale }: StatsContentProps) {
  const { t } = useTranslation();
  const emptyLabel = t("stats.empty");
  const max = Math.max(0, ...data.views.series.map((point) => point.count));
  const referrers = data.referrers.map((row) => ({
    key: row.host === "" ? "direct" : row.host,
    label: row.host === "" ? t("stats.direct") : row.host,
    count: row.count,
  }));
  const countries = data.countries.map((row) => ({
    key: row.code,
    label: countryName(row.code, locale),
    count: row.count,
  }));
  const clicks = data.clicks.map((row) => ({
    key: row.card,
    label: cardLabel(document, row.card, t("stats.deletedLink")),
    count: row.count,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {t("stats.totalViews")}
        </span>
        <span
          className="text-2xl font-semibold tabular-nums text-foreground"
          data-slot="stats-total"
        >
          {formatCount(data.views.total, locale)}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-xs font-semibold text-foreground">
          {t("stats.viewsPerDay")}
        </h3>

        <div
          aria-label={t("stats.viewsPerDay")}
          className="flex h-24 items-end gap-0.5"
          role="group"
        >
          {data.views.series.map((point) => {
            const percent = max > 0 ? Math.round((point.count / max) * 100) : 0;
            const label = t("stats.barLabel", {
              day: point.day,
              count: formatCount(point.count, locale),
            });

            return (
              <div
                aria-label={label}
                className="stats-bar min-w-0 flex-1 rounded-sm bg-primary/70"
                data-slot="stats-bar"
                key={point.day}
                role="img"
                style={{
                  height: `${point.count > 0 ? Math.max(percent, 4) : 0}%`,
                }}
                title={label}
              />
            );
          })}
        </div>
      </div>

      <StatsList
        emptyLabel={emptyLabel}
        items={referrers}
        locale={locale}
        title={t("stats.referrers")}
      />
      <StatsList
        emptyLabel={emptyLabel}
        items={countries}
        locale={locale}
        title={t("stats.countries")}
      />
      <StatsList
        emptyLabel={emptyLabel}
        items={clicks}
        locale={locale}
        title={t("stats.clicks")}
      />
    </div>
  );
}

export default function StatsPanel() {
  const { t, i18n } = useTranslation();
  const premium = usePremium();
  const { slug, document } = usePageDocument();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<StatsRange>(30);
  const [data, setData] = useState<StatsData | null>(null);
  const [status, setStatus] = useState<StatsStatus>("idle");
  const [reloadCount, setReloadCount] = useState(0);
  const locale: SupportedLanguage = i18n.language === "fr" ? "fr" : "en";

  useEffect(() => {
    if (!premium || !open) {
      return;
    }

    const controller = new AbortController();
    setStatus("loading");
    fetchStats(slug, days, controller.signal).then(
      (stats) => {
        if (controller.signal.aborted) {
          return;
        }

        setData(stats);
        setStatus("ready");
      },
      () => {
        if (controller.signal.aborted) {
          return;
        }

        setStatus("error");
      },
    );

    return () => controller.abort();
  }, [days, open, premium, reloadCount, slug]);

  if (!premium) {
    return (
      <section className="flex flex-col gap-3">
        <h2>
          <Link
            className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            href="/premium"
          >
            <span className="flex items-center gap-2">
              <BarChart3 aria-hidden="true" />
              {t("stats.title")}
            </span>
            <span className="flex shrink-0 items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              <Lock aria-hidden className="size-3" />
              {t("stats.premiumBadge")}
            </span>
          </Link>
        </h2>
      </section>
    );
  }

  const selectRange = (value: string) => {
    const next = Number(value) as StatsRange;

    if (next === days) {
      return;
    }

    setDays(next);
    setStatus("loading");
  };

  return (
    <section className="flex flex-col gap-3">
      <h2>
        <button
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted"
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          <span className="flex items-center gap-2">
            <BarChart3 aria-hidden="true" />
            {t("stats.title")}
          </span>
          <ChevronRight
            aria-hidden="true"
            className={`text-muted-foreground transition-transform ${
              open ? "rotate-90" : ""
            }`}
          />
        </button>
      </h2>

      {open ? (
        <div className="flex flex-col gap-4">
          <ButtonGroup
            ariaLabel={t("stats.rangeLabel")}
            onChange={selectRange}
            options={STATS_RANGES.map((range) => ({
              value: String(range),
              label: t(`stats.range${range}`),
            }))}
            value={String(days)}
          />

          {status === "ready" && data ? (
            <StatsContent data={data} document={document} locale={locale} />
          ) : status === "error" ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground" role="alert">
                {t("stats.error")}
              </p>
              <Button
                onClick={() => setReloadCount((count) => count + 1)}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("stats.retry")}
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground" role="status">
              {t("stats.loading")}
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
