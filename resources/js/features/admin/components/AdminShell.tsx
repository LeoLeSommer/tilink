import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { buttonVariants } from "@/shared/components/ui/button";
import I18nProvider from "@/shared/components/I18nProvider";
import type { SupportedLanguage } from "@/i18n";

export type AdminTab = "funnel" | "reports";

export type AdminShellProps = {
  activeTab?: AdminTab;
  locale: SupportedLanguage;
  children: ReactNode;
};

const ADMIN_TABS = [
  { key: "funnel", href: "/admin/funnel", labelKey: "admin.tabs.funnel" },
  { key: "reports", href: "/admin/reports", labelKey: "admin.tabs.reports" },
] as const;

export default function AdminShell({
  activeTab = "funnel",
  locale,
  children,
}: AdminShellProps) {
  return (
    <I18nProvider locale={locale}>
      <AdminShellFrame activeTab={activeTab}>{children}</AdminShellFrame>
    </I18nProvider>
  );
}

function AdminShellFrame({
  activeTab,
  children,
}: {
  activeTab: AdminTab;
  children: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <main
      className="relative min-h-dvh text-foreground outline-none"
      tabIndex={-1}
    >
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-5 pt-6 pb-12 sm:pt-10 sm:pb-16">
        <header className="flex flex-col gap-4">
          <Link
            className={cn(
              buttonVariants({ variant: "ghost", size: "default" }),
              "-ml-3 h-9 self-start border border-border bg-card text-muted-foreground hover:text-foreground",
            )}
            href="/"
          >
            <ArrowLeft aria-hidden="true" />
            {t("admin.backHome")}
          </Link>
          <h1 className="font-display text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">
            {t("admin.title")}
          </h1>
        </header>

        <nav
          aria-label={t("admin.tabs.label")}
          className="flex flex-wrap items-center gap-2 border-b border-border"
        >
          {ADMIN_TABS.map((tab) => {
            const active = tab.key === activeTab;

            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-t-lg px-3.5 text-sm focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none first:-ml-3.5",
                  active
                    ? "font-semibold text-foreground underline decoration-2 underline-offset-[11px]"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
                href={tab.href}
                key={tab.key}
              >
                {t(tab.labelKey)}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-col gap-6">{children}</div>
      </div>
    </main>
  );
}
