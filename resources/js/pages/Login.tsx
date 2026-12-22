import LoginForm from "@/features/auth/components/LoginForm";
import I18nProvider from "@/shared/components/I18nProvider";

interface Props {
  locale: string;
  googleEnabled?: boolean;
}

export default function Login({ locale, googleEnabled = false }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale} showAccessibilityMenu>
      <LoginForm googleEnabled={googleEnabled} />
    </I18nProvider>
  );
}
