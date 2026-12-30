import AdminShell from "@/features/admin/components/AdminShell";
import ReportsContent from "@/features/admin/components/ReportsContent";
import type { AbuseReportRow } from "@/features/admin/types";

interface Props {
  locale: string;
  reports: AbuseReportRow[];
}

export default function Reports({ locale, reports }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <AdminShell activeTab="reports" locale={supportedLocale}>
      <ReportsContent locale={supportedLocale} reports={reports} />
    </AdminShell>
  );
}
