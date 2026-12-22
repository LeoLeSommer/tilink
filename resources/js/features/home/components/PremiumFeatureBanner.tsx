"use client";

import { Link } from "@inertiajs/react";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { buttonVariants } from "@/shared/components/ui/button";
import usePresence from "@/shared/hooks/usePresence";

export type PremiumFeatureBannerProps = {
  active: boolean;
};

export default function PremiumFeatureBanner({
  active,
}: PremiumFeatureBannerProps) {
  const { t } = useTranslation();
  const present = usePresence(active, 200);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!active) {
      setShown(false);
      return;
    }

    const frame = requestAnimationFrame(() => setShown(true));

    return () => cancelAnimationFrame(frame);
  }, [active]);

  if (!present) {
    return null;
  }

  return (
    <div className="premium-feature-banner" data-active={active && shown}>
      <div className="premium-feature-banner-inner">
        <div
          className="premium-feature-banner-card mt-1 flex flex-col gap-2.5 rounded-2xl border border-border bg-[linear-gradient(180deg,var(--card)_0%,var(--surface)_175%)] p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          role="status"
        >
          <div className="flex items-center gap-2.5">
            <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <Sparkles aria-hidden className="size-[13px]" />
            </span>

            <div className="flex min-w-0 flex-col">
              <p className="text-[12.5px] leading-tight font-semibold text-foreground">
                {t("home.widgets.common.premiumBannerTitle")}
              </p>
              <p className="text-xs leading-snug text-muted-foreground">
                {t("home.widgets.common.premiumBannerHint")}
              </p>
            </div>
          </div>

          <Link
            className={buttonVariants({
              className: "h-8 w-full text-xs",
              size: "sm",
            })}
            href="/premium"
          >
            {t("theme.previewUnlock", { price: t("premium.price.monthly") })}
          </Link>
        </div>
      </div>
    </div>
  );
}
