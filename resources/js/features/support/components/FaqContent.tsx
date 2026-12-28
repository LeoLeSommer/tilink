import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { useTranslation } from "react-i18next";

import SupportShell from "@/features/support/components/SupportShell";
import type { FaqSection } from "@/features/support/types";
import { buttonVariants } from "@/shared/components/ui/button";

export type FaqContentProps = {
  supportEmail: string;
};

export default function FaqContent({ supportEmail }: FaqContentProps) {
  const { t } = useTranslation();
  const sections = t("faq.sections", {
    returnObjects: true,
    supportEmail,
  }) as unknown as FaqSection[];

  return (
    <SupportShell titleKey="faq.title" introKey="faq.intro">
      <div className="flex flex-col gap-10">
        {sections.map((section) => (
          <section className="flex flex-col gap-5" key={section.heading}>
            <h2 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {section.heading}
            </h2>
            {section.items.map((item) => (
              <div className="flex flex-col gap-2" key={item.id}>
                <h3 className="text-base font-semibold text-pretty text-foreground sm:text-lg">
                  {item.question}
                </h3>
                <p className="text-base leading-[1.6] text-pretty text-foreground">
                  {item.answer}
                </p>
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-8">
        <Link
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-11 px-5",
          )}
          href="/contact"
        >
          {t("faq.contactCta")}
        </Link>
        <Link
          className="inline-flex min-h-11 items-center rounded-sm text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          href="/legal/privacy"
        >
          {t("faq.privacyLink")}
        </Link>
      </div>
    </SupportShell>
  );
}
