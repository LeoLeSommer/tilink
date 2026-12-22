"use client";

import { useMemo } from "react";
import { I18nextProvider } from "react-i18next";

import { createI18n, type SupportedLanguage } from "@/i18n";
import AccessibilityMenu from "@/shared/a11y/AccessibilityMenu";
import AccessibilityProvider from "@/shared/a11y/AccessibilityProvider";
import BaseModeProvider from "@/shared/components/BaseModeProvider";

export type I18nProviderProps = {
  locale: SupportedLanguage;
  children: React.ReactNode;
  showAccessibilityMenu?: boolean;
};

export default function I18nProvider({
  locale,
  children,
  showAccessibilityMenu = false,
}: I18nProviderProps) {
  const i18n = useMemo(() => createI18n(locale), [locale]);

  return (
    <I18nextProvider i18n={i18n}>
      <BaseModeProvider>
        <AccessibilityProvider>
          {children}
          {showAccessibilityMenu ? <AccessibilityMenu /> : null}
        </AccessibilityProvider>
      </BaseModeProvider>
    </I18nextProvider>
  );
}
