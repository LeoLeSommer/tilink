"use client";

import { OTPField } from "@base-ui/react/otp-field";
import { Link, router, useForm, usePage } from "@inertiajs/react";
import { cn } from "cn";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  completeCodeSubmission,
  getLoginNotice,
  LOGIN_CODE_LENGTH,
} from "@/features/auth/helpers/login";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import useReducedMotion from "@/shared/hooks/useReducedMotion";

import AuthShell from "./AuthShell";

const STEP_FADE_MS = 240;
const RESENT_RESET_MS = 3000;
const CODE_SLOTS = Array.from(
  { length: LOGIN_CODE_LENGTH },
  (_, index) => index,
);

export default function LoginForm({
  googleEnabled = false,
}: {
  googleEnabled?: boolean;
}) {
  const { t } = useTranslation();
  const page = usePage();
  const reducedMotion = useReducedMotion();
  const csrfToken =
    (page.props as { csrfToken?: string } | undefined)?.csrfToken ?? "";
  const { data, setData, post, processing, errors } = useForm({ email: "" });
  const codeForm = useForm({ code: "" });
  const {
    sent,
    error,
    email: sentEmail,
  } = getLoginNotice(page.flash as Record<string, unknown> | undefined);
  const [step, setStep] = useState<"email" | "sent">(sent ? "sent" : "email");
  const [leaving, setLeaving] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (!sent) {
      setLeaving(false);
      if (step !== "email") {
        setStep("email");
      }
      return;
    }

    if (step !== "email") {
      return;
    }

    if (reducedMotion) {
      setStep("sent");
      return;
    }

    setLeaving(true);
    const timer = setTimeout(() => {
      setStep("sent");
      setLeaving(false);
    }, STEP_FADE_MS);

    return () => clearTimeout(timer);
  }, [sent, step, reducedMotion]);

  useEffect(() => {
    if (!resent) {
      return;
    }

    const timer = setTimeout(() => setResent(false), RESENT_RESET_MS);

    return () => clearTimeout(timer);
  }, [resent]);

  const email = sentEmail ?? data.email;
  const code = codeForm.data.code;
  const codeError = error ?? codeForm.errors.code ?? null;
  const visibleCodeError = code === "" ? codeError : null;
  const emailRef = useRef<HTMLInputElement>(null);
  const firstCodeRef = useRef<HTMLInputElement>(null);
  const hadEmailErrorRef = useRef(false);
  const hadCodeErrorRef = useRef(false);
  const emailError = errors.email ?? null;

  useEffect(() => {
    const hasError = emailError !== null || error !== null;

    if (hasError && !hadEmailErrorRef.current) {
      emailRef.current?.focus();
    }

    hadEmailErrorRef.current = hasError;
  }, [emailError, error]);

  useEffect(() => {
    if (visibleCodeError !== null && !hadCodeErrorRef.current) {
      firstCodeRef.current?.focus();
    }

    hadCodeErrorRef.current = visibleCodeError !== null;
  }, [visibleCodeError]);

  const resend = () => {
    if (!email || resending) {
      return;
    }

    setResending(true);
    setResent(false);
    router.post(
      "/login",
      { email },
      {
        preserveState: true,
        preserveScroll: true,
        onSuccess: () => setResent(true),
        onFinish: () => setResending(false),
      },
    );
  };

  const submitCode = (value: string) => {
    const payload = completeCodeSubmission(value, email);
    if (!payload || codeForm.processing) {
      return;
    }

    codeForm.transform(() => payload);
    codeForm.post("/login/code", {
      preserveState: true,
      preserveScroll: true,
      onSuccess: (responsePage) => {
        const flash = responsePage.flash as Record<string, unknown> | undefined;
        const flashError =
          typeof flash?.error === "string" && flash.error.trim() !== "";
        if (flashError || Object.keys(responsePage.props.errors).length > 0) {
          codeForm.setData("code", "");
        }
      },
    });
  };

  if (sent && step === "sent") {
    return (
      <AuthShell
        backHref="/login"
        backLabel={t("login.back")}
        description={t("login.sentMessage")}
        key="sent"
        title={t("login.sentTitle")}
      >
        <form
          className="auth-field flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            submitCode(code);
          }}
        >
          {visibleCodeError ? (
            <Alert variant="destructive">
              <AlertDescription>{visibleCodeError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-2 text-left">
            <Label
              className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"
              htmlFor="sign-in-code"
            >
              {t("login.codeLabel")}
            </Label>
            <OTPField.Root
              aria-label={t("login.codeLabel")}
              autoComplete="one-time-code"
              className="flex items-center justify-between gap-2"
              disabled={codeForm.processing}
              id="sign-in-code"
              length={LOGIN_CODE_LENGTH}
              onValueChange={(value) => codeForm.setData("code", value)}
              onValueComplete={(value) => submitCode(value)}
              value={code}
            >
              {CODE_SLOTS.map((index) => (
                <OTPField.Input
                  aria-invalid={visibleCodeError ? true : undefined}
                  aria-labelledby={`sign-in-code-slot-${index + 1}`}
                  className="size-11 rounded-xl border border-input bg-transparent text-center text-lg font-medium text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:size-12"
                  key={index}
                  ref={index === 0 ? firstCodeRef : undefined}
                />
              ))}
            </OTPField.Root>
            {CODE_SLOTS.map((index) => (
              <span
                className="sr-only"
                id={`sign-in-code-slot-${index + 1}`}
                key={index}
              >
                {t("login.codeDigitLabel", { index: index + 1 })}
              </span>
            ))}
          </div>

          <Button
            className="h-11 w-full rounded-2xl text-sm"
            disabled={resending || !email}
            onClick={resend}
            type="button"
            variant="outline"
          >
            <RefreshCw
              aria-hidden="true"
              className={resending ? "motion-safe:animate-spin" : undefined}
            />
            {resending
              ? t("login.resending")
              : resent
                ? t("login.resent")
                : t("login.resend")}
          </Button>
        </form>

        <noscript>
          <form
            action="/login/code"
            className="mt-4 flex flex-col gap-4"
            method="post"
          >
            <input name="_token" type="hidden" value={csrfToken} />
            <input name="email" type="hidden" value={email} />
            <div className="flex flex-col gap-2 text-left">
              <Label htmlFor="native-sign-in-code">
                {t("login.codeLabel")}
              </Label>
              <Input
                autoComplete="one-time-code"
                id="native-sign-in-code"
                inputMode="numeric"
                maxLength={LOGIN_CODE_LENGTH}
                name="code"
                pattern="[0-9]{6}"
                required
                type="text"
              />
            </div>
            <Button className="h-11 w-full rounded-2xl text-sm" type="submit">
              {t("login.submitCode")}
            </Button>
          </form>
        </noscript>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      backHref="/"
      backLabel={t("login.backHome")}
      className={cn(leaving && "auth-step-leaving")}
      key="email"
      title={t("login.title")}
    >
      <div className="flex flex-col gap-5">
        <form
          action="/login"
          className="flex flex-col gap-5"
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            post("/login");
          }}
        >
          <input name="_token" type="hidden" value={csrfToken} />
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="auth-field flex flex-col gap-2 text-left">
            <Label
              className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"
              htmlFor="email"
            >
              {t("login.emailLabel")}
            </Label>
            <div className="relative">
              <Input
                aria-describedby={emailError ? "email-error" : undefined}
                aria-invalid={errors.email ? true : undefined}
                autoComplete="email"
                className="h-12 rounded-2xl bg-transparent pr-14 pl-4 text-base md:text-base"
                id="email"
                name="email"
                onChange={(event) => setData("email", event.target.value)}
                placeholder={t("login.emailPlaceholder")}
                ref={emailRef}
                type="email"
                value={data.email}
              />
              <Button
                aria-label={t("login.submit")}
                className="absolute top-1/2 right-1.5 size-9 -translate-y-1/2 rounded-[10px]"
                disabled={processing}
                size="icon"
                type="submit"
              >
                <ArrowRight aria-hidden="true" />
                <span className="sr-only">{t("login.submit")}</span>
              </Button>
            </div>
            {errors.email ? (
              <p className="text-sm text-destructive" id="email-error">
                {errors.email}
              </p>
            ) : null}
          </div>
        </form>

        {googleEnabled ? (
          <Link
            className="auth-field inline-flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-transparent bg-[#131314] px-4 text-sm font-medium text-[#e3e3e3] shadow-[0_1px_2px_rgba(0,0,0,0.24)] transition-colors outline-none hover:bg-[#1f1f1f] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-[#2a2a2b] dark:border-[#dadce0] dark:bg-white dark:text-[#3c4043] dark:shadow-[0_1px_2px_rgba(60,64,67,0.12)] dark:hover:bg-[#f8f9fa] dark:active:bg-[#f1f3f4]"
            href="/auth/google/redirect"
          >
            <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 48 48">
              <path
                d="M43.61 20.08H24v7.72h11.3c-.54 2.78-2.06 5.14-4.4 6.72v5.58h7.12c4.16-3.83 6.56-9.47 6.56-16.16 0-1.34-.12-2.62-.34-3.86z"
                fill="#4285F4"
              />
              <path
                d="M24 44c5.94 0 10.92-1.97 14.56-5.34l-7.12-5.58c-1.97 1.32-4.5 2.1-7.44 2.1-5.73 0-10.58-3.87-12.32-9.07H4.32v5.76C7.94 39.24 15.4 44 24 44z"
                fill="#34A853"
              />
              <path
                d="M11.68 26.11A11.94 11.94 0 0 1 11.06 24c0-.73.13-1.44.3-2.11v-5.76H4.32A19.94 19.94 0 0 0 4 24c0 3.23.78 6.28 2.16 8.98l5.52-6.87z"
                fill="#FBBC05"
              />
              <path
                d="M24 11.82c3.23 0 6.13 1.11 8.41 3.29l6.32-6.32C34.92 5.23 29.94 4 24 4 15.4 4 7.94 8.76 4.32 15.02l7.36 5.72C13.42 15.69 18.27 11.82 24 11.82z"
                fill="#EA4335"
              />
            </svg>
            {t("login.continueWithGoogle")}
          </Link>
        ) : null}
      </div>
    </AuthShell>
  );
}
