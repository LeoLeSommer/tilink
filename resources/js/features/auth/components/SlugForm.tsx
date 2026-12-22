"use client";

import { useForm } from "@inertiajs/react";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { slugErrorKey, slugPreviewUrl } from "@/features/auth/helpers/slug";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

import AuthShell from "./AuthShell";

export type SlugFormProps = {
  baseUrl: string;
};

export default function SlugForm({ baseUrl }: SlugFormProps) {
  const { t } = useTranslation();
  const { data, setData, post, processing, errors } = useForm({ slug: "" });
  const slugInputRef = useRef<HTMLInputElement>(null);
  const slugError = errors.slug;

  useEffect(() => {
    if (slugError) {
      slugInputRef.current?.focus();
    }
  }, [slugError]);

  return (
    <AuthShell description={t("slug.description")} title={t("slug.title")}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          post("/onboarding/slug");
        }}
      >
        <div className="auth-field flex flex-col gap-2 text-left">
          <Label
            className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"
            htmlFor="slug"
          >
            {t("slug.label")}
          </Label>
          <div className="relative">
            <Input
              aria-describedby={slugError ? "slug-error" : undefined}
              aria-errormessage={slugError ? "slug-error" : undefined}
              aria-invalid={slugError ? true : undefined}
              autoCapitalize="none"
              autoComplete="off"
              className="h-12 rounded-2xl bg-transparent pr-14 pl-4 text-base md:text-base"
              id="slug"
              name="slug"
              onChange={(event) => setData("slug", event.target.value)}
              placeholder={t("slug.placeholder")}
              ref={slugInputRef}
              spellCheck={false}
              type="text"
              value={data.slug}
            />
            <Button
              aria-label={t("slug.submit")}
              className="absolute top-1/2 right-1.5 size-9 -translate-y-1/2 rounded-[10px]"
              disabled={processing}
              size="icon"
              type="submit"
            >
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
          {slugError ? (
            <p
              className="text-sm text-destructive"
              id="slug-error"
              role="alert"
            >
              {t(slugErrorKey(slugError) ?? slugError)}
            </p>
          ) : null}
          <p className="text-xs leading-relaxed break-all text-muted-foreground">
            {t("slug.preview")}{" "}
            <span className="text-foreground">
              {slugPreviewUrl(baseUrl, data.slug)}
            </span>
          </p>
        </div>
      </form>
    </AuthShell>
  );
}
