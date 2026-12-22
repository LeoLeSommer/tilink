import SlugForm from "@/features/auth/components/SlugForm";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  baseUrl: string;
}

export default function Slug({ locale, baseUrl }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale} showAccessibilityMenu>
      <SlugForm baseUrl={baseUrl} />
    </I18nProvider>
  );
}
