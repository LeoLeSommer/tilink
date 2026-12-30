"use client";

import { Link } from "@inertiajs/react";
import { ArrowLeft, Check, Star } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { CheckoutInterval } from "@/features/premium/helpers/premiumApi";
import {
  openPortal,
  startCheckout,
} from "@/features/premium/helpers/premiumApi";
import type { PremiumAccount } from "@/features/premium/types";
import type { SupportedLanguage } from "@/i18n";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { cn } from "cn";

export type PremiumContentProps = {
  locale: SupportedLanguage;
  premium: boolean;
  account: PremiumAccount | null;
  signedIn: boolean;
  dashboardHref?: string | null;
};

type PendingAction = CheckoutInterval | "portal" | null;

const OFFERS = [
  {
    interval: "monthly",
    nameKey: "premium.offers.monthly",
    priceKey: "premium.price.monthly",
    annual: false,
  },
  {
    interval: "annual",
    nameKey: "premium.offers.annual",
    priceKey: "premium.price.annual",
    annual: true,
  },
] as const;

const BENEFITS = [
  "premium.benefits.themes",
  "premium.benefits.wallpapers",
  "premium.benefits.video",
  "premium.benefits.gallery",
  "premium.benefits.playlist",
  "premium.benefits.stats",
  "premium.benefits.badge",
] as const;

function formatDate(value: string | null, locale: SupportedLanguage): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export default function PremiumContent({
  locale,
  premium,
  account,
  signedIn,
  dashboardHref = null,
}: PremiumContentProps) {
  const { t } = useTranslation();
  const [pending, setPending] = useState<PendingAction>(null);
  const [unavailable, setUnavailable] = useState(false);
  const periodEnd = formatDate(account?.currentPeriodEnd ?? null, locale);
  const backHref = dashboardHref ?? "/";
  const backLabel = t(
    dashboardHref ? "premium.backToPage" : "premium.backHome",
  );

  const redirect = async (action: PendingAction) => {
    if (!action || pending !== null) {
      return;
    }

    setPending(action);
    setUnavailable(false);
    const url = await (
      action === "portal" ? openPortal() : startCheckout(action)
    ).catch(() => null);

    if (url) {
      window.location.assign(url);
      return;
    }

    setPending(null);
    setUnavailable(true);
  };

  const statusKey = account?.cancelAtPeriodEnd
    ? periodEnd
      ? "premium.status.endsOn"
      : "premium.status.active"
    : account?.status === "trialing" && periodEnd
      ? "premium.status.trialUntil"
      : "premium.status.active";

  return (
    <main className="relative min-h-dvh text-foreground">
      <Link
        aria-label={backLabel}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "premium-reveal absolute top-[calc(env(safe-area-inset-top)+1rem)] left-4 size-11 rounded-full sm:left-5",
        )}
        href={backHref}
      >
        <ArrowLeft aria-hidden="true" />
        <span className="sr-only">{backLabel}</span>
      </Link>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 pt-20 pb-12 sm:pt-24 sm:pb-20">
        <header className="premium-reveal flex flex-col items-center gap-3 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            <Star aria-hidden="true" className="size-3.5" />
            {t("premium.badge")}
          </span>
          <h1 className="bg-gradient-to-br from-foreground via-foreground to-muted-foreground bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
            {t("premium.title")}
          </h1>
          <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
            {t("premium.pitch")}
          </p>
        </header>

        {unavailable ? (
          <Alert variant="destructive">
            <AlertDescription>{t("premium.unavailable")}</AlertDescription>
          </Alert>
        ) : null}

        {premium ? (
          <Card
            className="premium-reveal rounded-2xl border-primary/30 bg-gradient-to-b from-primary/15 via-card to-card shadow-xl shadow-primary/10 [animation-delay:80ms]"
            style={{ animationDelay: "80ms" }}
          >
            <CardHeader className="gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                <Star aria-hidden="true" className="size-3.5" />
                {t("premium.status.title")}
              </span>
              <CardTitle className="text-2xl font-semibold text-foreground">
                {t(statusKey, { date: periodEnd })}
              </CardTitle>
            </CardHeader>
            <CardFooter className="pb-4">
              <Button
                className="h-11 w-full rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 transition-transform hover:scale-[1.02] sm:w-auto"
                disabled={pending !== null}
                onClick={() => {
                  void redirect("portal");
                }}
                size="lg"
                type="button"
              >
                {t("premium.status.manage")}
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <>
            <section className="grid items-stretch gap-4 md:grid-cols-2 md:gap-6">
              {OFFERS.map((offer, index) => (
                <Card
                  className={cn(
                    "premium-reveal relative h-full rounded-2xl transition-all duration-300 hover:-translate-y-1",
                    offer.annual
                      ? "bg-gradient-to-b from-primary/10 via-card to-card shadow-xl shadow-primary/10 ring-2 ring-primary md:scale-[1.03] hover:shadow-2xl hover:shadow-primary/15"
                      : "bg-card/80 shadow-sm ring-1 ring-border backdrop-blur-sm hover:border-primary/40 hover:shadow-lg",
                  )}
                  key={offer.interval}
                  style={{ animationDelay: `${80 + index * 90}ms` }}
                >
                  <CardHeader className="gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <CardTitle className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                          {t(offer.nameKey)}
                        </CardTitle>
                        {offer.annual ? (
                          <span className="w-fit rounded-full bg-primary/15 px-2 py-0.5 text-[0.7rem] font-semibold text-primary">
                            {t("premium.offers.recommended")}
                          </span>
                        ) : null}
                      </div>
                      {offer.annual ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-primary to-primary/75 px-3 py-1 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/30">
                          {t("premium.price.annualSaving")}
                        </span>
                      ) : null}
                    </div>
                    {offer.annual ? (
                      <div className="flex items-end gap-2">
                        <p className="text-4xl font-bold tracking-tight text-foreground">
                          {t(offer.priceKey)}
                        </p>
                        <p className="pb-1 text-base font-medium text-muted-foreground line-through decoration-destructive/60">
                          {t("premium.price.annualFullPrice")}
                        </p>
                      </div>
                    ) : (
                      <p className="text-4xl font-bold tracking-tight text-foreground">
                        {t(offer.priceKey)}
                      </p>
                    )}
                    {offer.annual ? (
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-medium text-foreground">
                          {t("premium.price.annualEquivalent")}
                        </p>
                        <p className="w-fit rounded-lg bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                          {t("premium.price.annualSaveNote")}
                        </p>
                      </div>
                    ) : null}
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-4">
                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Star
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-primary"
                      />
                      {t("premium.trialNote")}
                    </p>
                  </CardContent>
                  <CardFooter className="pb-4">
                    <Button
                      className={cn(
                        "h-11 w-full rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 transition-transform hover:scale-[1.02] active:scale-[0.99]",
                        offer.annual ? "" : "shadow-none",
                      )}
                      disabled={!signedIn || pending !== null}
                      onClick={() => {
                        void redirect(offer.interval);
                      }}
                      size="lg"
                      type="button"
                      variant={offer.annual ? "default" : "outline"}
                    >
                      {t("premium.tryOffer", {
                        price: t(offer.priceKey),
                      })}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </section>

            {signedIn ? null : (
              <p
                className="premium-reveal flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-muted-foreground"
                style={{ animationDelay: "260ms" }}
              >
                {t("premium.loginPrompt")}
                <Link
                  className="font-semibold text-primary underline underline-offset-4 transition-colors hover:text-primary/80"
                  href="/login"
                >
                  {t("premium.loginLink")}
                </Link>
              </p>
            )}

            <p
              className="premium-reveal flex items-start gap-3 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4 py-4 text-sm text-foreground shadow-sm"
              style={{ animationDelay: "300ms" }}
            >
              <Star
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span>{t("premium.founderNote")}</span>
            </p>
          </>
        )}

        <section
          className="premium-reveal flex flex-col gap-4"
          style={{ animationDelay: "340ms" }}
        >
          <h2 className="text-center text-xl font-semibold tracking-tight">
            {t("premium.benefits.title")}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {BENEFITS.map((key) => (
              <li
                className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/70 p-4 text-sm shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                key={key}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Check aria-hidden="true" className="size-3.5" />
                </span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
