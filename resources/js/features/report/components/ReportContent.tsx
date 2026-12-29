"use client";

import { Link, useForm, usePage } from "@inertiajs/react";
import { cn } from "cn";
import { ArrowLeft, Check, CircleAlert, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { REPORT_REASONS } from "@/features/report/helpers";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

export type ReportContentProps = {
  slug: string;
  pageName: string | null;
  sent?: boolean;
};

export default function ReportContent({
  slug,
  pageName,
  sent = false,
}: ReportContentProps) {
  const { t } = useTranslation();
  const page = usePage();
  const csrfToken =
    (page.props as { csrfToken?: string } | undefined)?.csrfToken ?? "";
  const { data, setData, post, processing, errors } = useForm({
    reason: "",
    details: "",
    reporter_email: "",
  });
  const reasonRef = useRef<HTMLSelectElement>(null);
  const detailsRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const reasonError = errors.reason ? t("report.errors.reason") : null;
  const detailsError = errors.details ? t("report.errors.details") : null;
  const emailError = errors.reporter_email ? t("report.errors.email") : null;
  const firstInvalid = reasonError
    ? "reason"
    : detailsError
      ? "details"
      : emailError
        ? "email"
        : null;
  const previousInvalidRef = useRef<string | null>(null);

  useEffect(() => {
    if (firstInvalid && firstInvalid !== previousInvalidRef.current) {
      if (firstInvalid === "reason") {
        reasonRef.current?.focus();
      } else if (firstInvalid === "details") {
        detailsRef.current?.focus();
      } else {
        emailRef.current?.focus();
      }
    }

    previousInvalidRef.current = firstInvalid;
  }, [firstInvalid]);

  const pageLabel = pageName?.trim()
    ? `${pageName.trim()} (/${slug})`
    : `/${slug}`;
  const backLabel = t("report.backToPage");
  const detailsDescribedBy = [
    detailsError ? "report-details-error" : null,
    "report-details-hint",
  ]
    .filter(Boolean)
    .join(" ");
  const emailDescribedBy = [
    emailError ? "report-email-error" : null,
    "report-email-hint",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main
      className="relative flex min-h-dvh items-center justify-center px-5 py-12 text-foreground outline-none"
      tabIndex={-1}
    >
      <Link
        aria-label={backLabel}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "absolute top-[calc(env(safe-area-inset-top)+1rem)] left-4 size-11 rounded-full sm:left-5",
        )}
        href={`/${slug}`}
      >
        <ArrowLeft aria-hidden="true" />
        <span className="sr-only">{backLabel}</span>
      </Link>

      <section className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
        {sent ? (
          <div className="flex min-h-[39.25rem] flex-col items-center justify-center gap-5 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Check aria-hidden="true" className="size-6" />
            </span>
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
                {t("report.sentTitle")}
              </h1>
              <p className="max-w-sm text-balance text-sm leading-relaxed text-muted-foreground">
                {t("report.sentMessage")}
              </p>
            </div>
            <Link
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-11 px-5",
              )}
              href="/"
            >
              {t("report.backHome")}
            </Link>
          </div>
        ) : (
          <div className="flex min-h-[39.25rem] flex-col gap-6">
            <header className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
                {t("report.title")}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("report.intro", { page: pageLabel })}
              </p>
            </header>

            <form
              action={`/report/${slug}`}
              className="flex flex-col gap-5"
              method="post"
              onSubmit={(event) => {
                event.preventDefault();
                post(`/report/${slug}`);
              }}
            >
              <input name="_token" type="hidden" value={csrfToken} />

              <div className="flex flex-col gap-2">
                <Label htmlFor="report-reason">{t("report.reasonLabel")}</Label>
                <select
                  aria-describedby={
                    reasonError ? "report-reason-error" : undefined
                  }
                  aria-invalid={reasonError ? true : undefined}
                  className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
                  disabled={processing}
                  id="report-reason"
                  name="reason"
                  onChange={(event) => setData("reason", event.target.value)}
                  ref={reasonRef}
                  value={data.reason}
                >
                  <option value="">{t("report.reasonPlaceholder")}</option>
                  {REPORT_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {t(`report.reasons.${reason}`)}
                    </option>
                  ))}
                </select>
                {reasonError ? (
                  <p
                    className="flex items-start gap-1.5 text-sm font-semibold text-destructive"
                    id="report-reason-error"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <span>{reasonError}</span>
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="report-details">
                  {t("report.detailsLabel")}
                </Label>
                <textarea
                  aria-describedby={detailsDescribedBy}
                  aria-invalid={detailsError ? true : undefined}
                  className="min-h-32 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-base leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
                  disabled={processing}
                  id="report-details"
                  maxLength={2000}
                  name="details"
                  onChange={(event) => setData("details", event.target.value)}
                  placeholder={t("report.detailsPlaceholder")}
                  ref={detailsRef}
                  rows={5}
                  value={data.details}
                />
                <p
                  className="text-xs leading-relaxed text-muted-foreground"
                  id="report-details-hint"
                >
                  {t("report.detailsHint")}
                </p>
                {detailsError ? (
                  <p
                    className="flex items-start gap-1.5 text-sm font-semibold text-destructive"
                    id="report-details-error"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <span>{detailsError}</span>
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="report-email">{t("report.emailLabel")}</Label>
                <Input
                  aria-describedby={emailDescribedBy}
                  aria-invalid={emailError ? true : undefined}
                  autoComplete="email"
                  className="h-10 rounded-lg bg-transparent text-base md:text-sm"
                  disabled={processing}
                  id="report-email"
                  name="reporter_email"
                  onChange={(event) =>
                    setData("reporter_email", event.target.value)
                  }
                  placeholder={t("report.emailPlaceholder")}
                  ref={emailRef}
                  type="email"
                  value={data.reporter_email}
                />
                <p
                  className="text-xs leading-relaxed text-muted-foreground"
                  id="report-email-hint"
                >
                  {t("report.emailHint")}
                </p>
                {emailError ? (
                  <p
                    className="flex items-start gap-1.5 text-sm font-semibold text-destructive"
                    id="report-email-error"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <span>{emailError}</span>
                  </p>
                ) : null}
              </div>

              <Button
                aria-busy={processing || undefined}
                className="h-11 w-full rounded-xl text-sm font-semibold"
                disabled={processing}
                type="submit"
              >
                {processing ? (
                  <Loader2
                    aria-hidden="true"
                    className="size-4 motion-safe:animate-spin"
                  />
                ) : null}
                {processing ? t("report.submitting") : t("report.submit")}
              </Button>
            </form>
          </div>
        )}
      </section>
    </main>
  );
}
