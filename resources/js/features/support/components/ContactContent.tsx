import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { Mail } from "lucide-react";
import { useTranslation } from "react-i18next";

import SupportShell from "@/features/support/components/SupportShell";
import { buttonVariants } from "@/shared/components/ui/button";

export type ContactContentProps = {
  supportEmail: string;
};

export default function ContactContent({ supportEmail }: ContactContentProps) {
  const { t } = useTranslation();

  return (
    <SupportShell
      titleKey="support.contact.title"
      introKey="support.contact.intro"
    >
      <section className="flex flex-col items-start gap-4">
        <h2 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {t("support.contact.emailHeading")}
        </h2>
        <a
          className={cn(
            buttonVariants({ variant: "default", size: "lg" }),
            "h-11 max-w-full shrink whitespace-normal break-all px-5 text-base",
          )}
          href={`mailto:${supportEmail}`}
        >
          <Mail aria-hidden="true" />
          <span>{supportEmail}</span>
        </a>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("support.contact.responseTime")}
        </p>
        <Link
          className="mt-4 inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          href="/faq"
        >
          {t("support.contact.faqLink")}
        </Link>
      </section>
    </SupportShell>
  );
}
