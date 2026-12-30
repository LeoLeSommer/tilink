"use client";

import { useForm } from "@inertiajs/react";
import { Check, CircleAlert, Loader2, X } from "lucide-react";
import { type FormEvent, type Ref, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

const MESSAGE_MAX_LENGTH = 2000;
const SUCCESS_MIN_HEIGHT = "min-h-[23rem]";

export type SuggestionField = "message" | "email";

export function suggestionErrorKey(field: SuggestionField): string {
  return `suggestions.errors.${field}`;
}

export type SuggestionDialogProps = {
  visible: boolean;
  onClose: () => void;
};

export function SuggestionSuccess({
  closeButtonRef,
  footerMinHeight,
  minHeight,
  onClose,
}: {
  closeButtonRef?: Ref<HTMLButtonElement>;
  footerMinHeight?: number | null;
  minHeight?: number | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <div
        className={`flex ${SUCCESS_MIN_HEIGHT} flex-col items-center justify-center gap-3 text-center`}
        style={minHeight ? { minHeight } : undefined}
      >
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Check aria-hidden="true" className="size-6" />
        </span>
        <div className="flex flex-col gap-1.5">
          <DialogTitle className="text-base font-medium">
            {t("suggestions.successTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("suggestions.successMessage")}
          </DialogDescription>
        </div>
      </div>

      <DialogFooter
        className="justify-center sm:justify-end"
        style={footerMinHeight ? { minHeight: footerMinHeight } : undefined}
      >
        <Button onClick={onClose} ref={closeButtonRef} type="button">
          {t("suggestions.close")}
        </Button>
      </DialogFooter>
    </>
  );
}

export default function SuggestionDialog({
  visible,
  onClose,
}: SuggestionDialogProps) {
  const { t } = useTranslation();
  const { data, setData, post, processing, errors, clearErrors } = useForm({
    message: "",
    email: "",
  });
  const [sent, setSent] = useState(false);
  const [successMinHeight, setSuccessMinHeight] = useState<number | null>(null);
  const [successFooterMinHeight, setSuccessFooterMinHeight] = useState<
    number | null
  >(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const formFooterRef = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const successCloseRef = useRef<HTMLButtonElement>(null);
  const visibleRef = useRef(visible);
  const wasVisibleRef = useRef(visible);
  visibleRef.current = visible;
  const messageError = errors.message ? t(suggestionErrorKey("message")) : null;
  const emailError = errors.email ? t(suggestionErrorKey("email")) : null;

  useEffect(() => {
    if (sent) {
      successCloseRef.current?.focus();
    }
  }, [sent]);

  useEffect(() => {
    if (processing) {
      return;
    }

    if (errors.message) {
      messageRef.current?.focus();
    } else if (errors.email) {
      emailRef.current?.focus();
    }
  }, [errors, processing]);

  useEffect(() => {
    if (wasVisibleRef.current && !visible) {
      setSent(false);
      setSuccessMinHeight(null);
      setSuccessFooterMinHeight(null);
      setData({ message: "", email: "" });
      clearErrors();
    }

    wasVisibleRef.current = visible;
  }, [clearErrors, setData, visible]);

  const handleClose = () => {
    setSent(false);
    setSuccessMinHeight(null);
    setSuccessFooterMinHeight(null);
    setData({ message: "", email: "" });
    clearErrors();
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    post("/suggestions", {
      preserveScroll: true,
      preserveState: true,
      onSuccess: () => {
        if (!visibleRef.current) {
          setData({ message: "", email: "" });
          clearErrors();
          return;
        }

        setSuccessMinHeight(contentRef.current?.offsetHeight ?? null);
        setSuccessFooterMinHeight(formFooterRef.current?.offsetHeight ?? null);
        setSent(true);
      },
    });
  };

  const messageDescribedBy = messageError
    ? "suggestion-message-error suggestion-message-hint"
    : "suggestion-message-hint";
  const emailDescribedBy = emailError
    ? "suggestion-email-error suggestion-email-hint"
    : "suggestion-email-hint";

  return (
    <Dialog
      open={visible}
      onOpenChange={(open) => {
        if (!open) {
          handleClose();
        }
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        initialFocus={messageRef}
        showCloseButton={false}
      >
        {sent ? null : (
          <Button
            aria-label={t("suggestions.close")}
            className="absolute top-2 right-2"
            onClick={handleClose}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </Button>
        )}

        {sent ? (
          <SuggestionSuccess
            closeButtonRef={successCloseRef}
            footerMinHeight={successFooterMinHeight}
            minHeight={successMinHeight}
            onClose={handleClose}
          />
        ) : (
          <>
            <div className="flex flex-col gap-4" ref={contentRef}>
              <DialogHeader className="pr-8">
                <DialogTitle>{t("suggestions.title")}</DialogTitle>
                <DialogDescription>
                  {t("suggestions.description")}
                </DialogDescription>
              </DialogHeader>

              <form
                className="flex flex-col gap-4"
                id="suggestion-form"
                noValidate
                onSubmit={handleSubmit}
              >
                <div className="flex flex-col gap-2">
                  <Label htmlFor="suggestion-message">
                    {t("suggestions.messageLabel")}
                  </Label>
                  <textarea
                    aria-describedby={messageDescribedBy}
                    aria-invalid={messageError ? true : undefined}
                    className="min-h-32 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-base leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
                    disabled={processing}
                    id="suggestion-message"
                    maxLength={MESSAGE_MAX_LENGTH}
                    name="message"
                    onChange={(event) => setData("message", event.target.value)}
                    placeholder={t("suggestions.messagePlaceholder")}
                    ref={messageRef}
                    rows={5}
                    value={data.message}
                  />
                  <p
                    className="text-xs leading-relaxed text-muted-foreground"
                    id="suggestion-message-hint"
                  >
                    {t("suggestions.messageHint")}
                  </p>
                  {messageError ? (
                    <p
                      className="flex items-start gap-1.5 text-sm font-semibold text-destructive"
                      id="suggestion-message-error"
                    >
                      <CircleAlert
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0"
                      />
                      <span>{messageError}</span>
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="suggestion-email">
                    {t("suggestions.emailLabel")}
                  </Label>
                  <Input
                    aria-describedby={emailDescribedBy}
                    aria-invalid={emailError ? true : undefined}
                    autoComplete="email"
                    className="h-10 rounded-lg bg-transparent text-base md:text-sm"
                    disabled={processing}
                    id="suggestion-email"
                    name="email"
                    onChange={(event) => setData("email", event.target.value)}
                    ref={emailRef}
                    type="email"
                    value={data.email}
                  />
                  <p
                    className="text-xs leading-relaxed text-muted-foreground"
                    id="suggestion-email-hint"
                  >
                    {t("suggestions.emailHint")}
                  </p>
                  {emailError ? (
                    <p
                      className="flex items-start gap-1.5 text-sm font-semibold text-destructive"
                      id="suggestion-email-error"
                    >
                      <CircleAlert
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0"
                      />
                      <span>{emailError}</span>
                    </p>
                  ) : null}
                </div>
              </form>
            </div>

            <DialogFooter ref={formFooterRef}>
              <Button
                disabled={processing}
                onClick={handleClose}
                type="button"
                variant="outline"
              >
                {t("suggestions.cancel")}
              </Button>
              <Button
                aria-busy={processing || undefined}
                disabled={processing}
                form="suggestion-form"
                type="submit"
              >
                {processing ? (
                  <Loader2
                    aria-hidden="true"
                    className="size-4 motion-safe:animate-spin"
                  />
                ) : null}
                {processing
                  ? t("suggestions.sending")
                  : t("suggestions.submit")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
