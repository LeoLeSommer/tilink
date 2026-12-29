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
