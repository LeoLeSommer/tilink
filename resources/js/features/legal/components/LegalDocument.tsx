"use client";

import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

import type {
  LegalDocumentKey,
  LegalIdentity,
  LegalSection,
} from "@/features/legal/types";
import { buttonVariants } from "@/shared/components/ui/button";

export type LegalDocumentProps = {
  document: LegalDocumentKey;
  legal: LegalIdentity;
};

export default function LegalDocument({ document, legal }: LegalDocumentProps) {
  const { t } = useTranslation();
  const backLabel = t("legal.backHome");
  const sections = t(`legal.${document}.sections`, {
    returnObjects: true,
    ...legal,
  }) as unknown as LegalSection[];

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
            {t(`legal.${document}.title`)}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("legal.prevailing")}
          </p>
        </header>
        <div className="flex flex-col gap-8">
          {sections.map((section) => (
            <section className="flex flex-col gap-3" key={section.heading}>
              <h2 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  className="text-base leading-[1.6] text-foreground"
                  key={paragraph}
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
