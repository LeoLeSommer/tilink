import type { SupportedLanguage } from "@/i18n";
import type { FunnelSource, FunnelStep } from "./types";

export const FUNNEL_RANGES = [7, 30, 90] as const;

function intlLocale(locale: SupportedLanguage): string {
  return locale === "fr" ? "fr-FR" : "en-US";
}

export function formatCount(value: number, locale: SupportedLanguage): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

export function formatConversion(
  count: number,
  previousCount: number | undefined,
  locale: SupportedLanguage,
): string | null {
  if (previousCount === undefined || previousCount <= 0) {
    return null;
  }

  return new Intl.NumberFormat(intlLocale(locale), {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(count / previousCount);
}

export function hasAnyFunnelData(
  steps: FunnelStep[],
  sources: FunnelSource[],
): boolean {
  return (
    steps.some((step) => step.count > 0) ||
    sources.some(
      (row) =>
        row.visits > 0 || row.signups > 0 || row.trials > 0 || row.premiums > 0,
    )
  );
}
