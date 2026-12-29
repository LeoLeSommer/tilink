import ReportContent from "@/features/report/components/ReportContent";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  slug: string;
  pageName: string | null;
  sent: boolean;
}

export default function Report({ locale, slug, pageName, sent }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale}>
      <ReportContent pageName={pageName} sent={sent} slug={slug} />
    </I18nProvider>
  );
}
