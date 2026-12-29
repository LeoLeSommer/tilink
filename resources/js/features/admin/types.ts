import type { SupportedLanguage } from "@/i18n";

export type FunnelStepKey =
  | "visit"
  | "login"
  | "slug"
  | "edited"
  | "trial"
  | "premium";

export type RangeDays = 7 | 30 | 90;

export type FunnelStep = {
  key: FunnelStepKey;
  count: number;
};

export type FunnelSource = {
  source: string;
  visits: number;
  signups: number;
  trials: number;
  premiums: number;
};

export type FunnelContentProps = {
  locale: SupportedLanguage;
  rangeDays: RangeDays;
  steps: FunnelStep[];
  sources: FunnelSource[];
};

export type ReportReason =
  | "illegal"
  | "impersonation"
  | "harassment"
  | "spam"
  | "other";

export type AbuseReportRow = {
  id: number;
  pageSlug: string;
  pageSuspended: boolean;
  reason: ReportReason;
  details: string;
  reporterEmail: string | null;
  createdAt: string;
};

export type ReportsContentProps = {
  locale: SupportedLanguage;
  reports: AbuseReportRow[];
};
