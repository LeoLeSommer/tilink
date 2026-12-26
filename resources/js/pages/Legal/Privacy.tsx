import LegalDocument from "@/features/legal/components/LegalDocument";
import type { LegalIdentity } from "@/features/legal/types";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  legal: LegalIdentity;
}

export default function Privacy({ locale, legal }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale}>
      <LegalDocument document="privacy" legal={legal} />
    </I18nProvider>
  );
}
