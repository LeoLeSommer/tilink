export const REPORT_REASONS = [
  "illegal",
  "impersonation",
  "harassment",
  "spam",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];
