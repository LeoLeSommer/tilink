import LandingContent from "@/features/landing/components/LandingContent";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  dashboardHref: string | null;
  hasPage: boolean;
  baseUrl: string;
}

export default function Landing({
  locale,
  dashboardHref,
  hasPage,
  baseUrl,
}: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale} showAccessibilityMenu={false}>
      <LandingContent
        baseUrl={baseUrl}
        dashboardHref={dashboardHref}
        hasPage={hasPage}
      />
    </I18nProvider>
  );
}
