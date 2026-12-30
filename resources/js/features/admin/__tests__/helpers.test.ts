import { describe, expect, it } from "vitest";

import {
  formatConversion,
  formatCount,
  formatReportDate,
  hasAnyFunnelData,
} from "@/features/admin/helpers";
import type { FunnelSource, FunnelStep } from "@/features/admin/types";

const NO_SOURCES: FunnelSource[] = [];

function stepsWith(counts: number[]): FunnelStep[] {
  const keys: FunnelStep["key"][] = [
    "visit",
    "login",
    "slug",
    "edited",
    "trial",
    "premium",
  ];
  return keys.map((key, index) => ({ key, count: counts[index] ?? 0 }));
}

describe("admin funnel helpers", () => {
  it("formats counts with the locale", () => {
    expect(formatCount(12345, "fr")).toBe(
      new Intl.NumberFormat("fr-FR").format(12345),
    );
    expect(formatCount(12345, "en")).toBe("12,345");
  });

  it("formats conversion ratios rounded to one decimal in both locales", () => {
    expect(formatConversion(32, 1000, "fr")).toBe(
      new Intl.NumberFormat("fr-FR", {
        style: "percent",
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(0.032),
    );
    expect(formatConversion(32, 1000, "fr")).toContain("3,2");
    expect(formatConversion(32, 1000, "en")).toBe("3.2%");
    expect(formatConversion(1, 3, "fr")).toContain("33,3");
    expect(formatConversion(2, 3, "en")).toBe("66.7%");
  });

  it("returns null ratio for the first step or a zero/empty previous step", () => {
    expect(formatConversion(10, undefined, "fr")).toBeNull();
    expect(formatConversion(10, 0, "fr")).toBeNull();
    expect(formatConversion(0, 100, "en")).toBe("0.0%");
  });

  it("detects global emptiness across steps and source metrics", () => {
    expect(hasAnyFunnelData(stepsWith([0, 0, 0, 0, 0, 0]), NO_SOURCES)).toBe(
      false,
    );
    expect(hasAnyFunnelData(stepsWith([0, 0, 5, 0, 0, 0]), NO_SOURCES)).toBe(
      true,
    );
    expect(
      hasAnyFunnelData(stepsWith([0, 0, 0, 0, 0, 0]), [
        { source: "", visits: 0, signups: 0, trials: 1, premiums: 0 },
      ]),
    ).toBe(true);
  });

  it("formats report dates in UTC for both locales and keeps invalid values", () => {
    const fr = formatReportDate("2026-12-15T12:00:00Z", "fr");
    const en = formatReportDate("2026-12-15T12:00:00Z", "en");

    expect(fr).toContain("15 décembre 2026");
    expect(fr).toContain("12:00");
    expect(fr).toContain("UTC");
    expect(en).toContain("December 15, 2026");
    expect(en).toContain("UTC");
    expect(formatReportDate("not-a-date", "en")).toBe("not-a-date");
  });
});
