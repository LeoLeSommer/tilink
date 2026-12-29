import AdminShell from "@/features/admin/components/AdminShell";
import FunnelContent from "@/features/admin/components/FunnelContent";
import type {
  FunnelSource,
  FunnelStep,
  RangeDays,
} from "@/features/admin/types";

interface Props {
  locale: string;
  rangeDays: RangeDays;
  steps: FunnelStep[];
  sources: FunnelSource[];
}

export default function Funnel({ locale, rangeDays, steps, sources }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <AdminShell locale={supportedLocale}>
      <FunnelContent
        locale={supportedLocale}
        rangeDays={rangeDays}
        sources={sources}
        steps={steps}
      />
    </AdminShell>
  );
}
