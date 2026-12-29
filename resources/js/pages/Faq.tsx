import FaqContent from "@/features/support/components/FaqContent";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  supportEmail: string;
}

export default function Faq({ locale, supportEmail }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale}>
      <FaqContent supportEmail={supportEmail} />
    </I18nProvider>
  );
}
