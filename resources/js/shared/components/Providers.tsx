"use client";

import { type ReactNode } from "react";

import type { SupportedLanguage } from "@/i18n";
import I18nProvider from "@/shared/components/I18nProvider";
import DevicePreviewProvider from "@/shared/components/DevicePreviewProvider";

export type ProvidersProps = {
  locale: SupportedLanguage;
  children: ReactNode;
  showAccessibilityMenu?: boolean;
};

export default function Providers({
  locale,
  children,
  showAccessibilityMenu = false,
}: ProvidersProps) {
  return (
    <I18nProvider locale={locale} showAccessibilityMenu={showAccessibilityMenu}>
      <DevicePreviewProvider>{children}</DevicePreviewProvider>
    </I18nProvider>
  );
}
