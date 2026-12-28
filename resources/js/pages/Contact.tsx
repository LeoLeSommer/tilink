import ContactContent from "@/features/support/components/ContactContent";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  supportEmail: string;
}

export default function Contact({ locale, supportEmail }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale}>
      <ContactContent supportEmail={supportEmail} />
    </I18nProvider>
  );
}
