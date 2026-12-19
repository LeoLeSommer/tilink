import LandingContent, {
  type ShowcasePage,
} from "@/features/landing/components/LandingContent";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  dashboardHref: string | null;
  hasPage: boolean;
  showcase: ShowcasePage[];
}

export default function Landing({
  locale,
  dashboardHref,
  hasPage,
  showcase,
}: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale}>
      <LandingContent
        dashboardHref={dashboardHref}
        hasPage={hasPage}
        showcase={showcase}
      />
    </I18nProvider>
  );
}
