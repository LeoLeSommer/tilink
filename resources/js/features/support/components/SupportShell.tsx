import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { buttonVariants } from "@/shared/components/ui/button";

export type SupportShellProps = {
  titleKey: string;
  introKey: string;
  children: ReactNode;
};

export default function SupportShell({
  titleKey,
  introKey,
  children,
}: SupportShellProps) {
  const { t } = useTranslation();
  const backLabel = t("support.backHome");

  return (
    <main
      className="relative min-h-dvh text-foreground outline-none"
      tabIndex={-1}
    >
      <Link
        aria-label={backLabel}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "absolute top-[calc(env(safe-area-inset-top)+1rem)] left-4 size-11 rounded-full sm:left-5",
        )}
        href="/"
      >
        <ArrowLeft aria-hidden="true" />
        <span className="sr-only">{backLabel}</span>
      </Link>
      <article className="mx-auto flex w-full max-w-[72ch] flex-col gap-8 px-5 pt-20 pb-12 sm:pt-24 sm:pb-20">
        <header className="flex flex-col gap-3">
          <h1 className="font-display bg-gradient-to-br from-foreground via-foreground to-muted-foreground bg-clip-text text-4xl font-bold tracking-tight text-balance text-transparent sm:text-5xl">
            {t(titleKey)}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {t(introKey)}
          </p>
        </header>
        {children}
      </article>
    </main>
  );
}
