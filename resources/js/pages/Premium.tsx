import PremiumContent from "@/features/premium/components/PremiumContent";
import type { PremiumAccount } from "@/features/premium/types";
import I18nProvider from "@/shared/components/I18nProvider";
import useAuth from "@/shared/hooks/useAuth";
import usePremium from "@/shared/hooks/usePremium";

interface Props {
  locale: string;
  premiumAccount?: PremiumAccount | null;
}

export default function Premium({ locale, premiumAccount = null }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";
  const { user } = useAuth();
  const premium = usePremium();

  return (
    <I18nProvider locale={supportedLocale} showAccessibilityMenu>
      <PremiumContent
        account={premium ? premiumAccount : null}
        locale={supportedLocale}
        premium={premium}
        signedIn={user !== null}
      />
    </I18nProvider>
  );
}
