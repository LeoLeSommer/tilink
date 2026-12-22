"use client";

import { useTranslation } from "react-i18next";

import { useAccessibility } from "@/shared/a11y/AccessibilityProvider";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

export type AccessibilityDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function AccessibilityDialog({
  open,
  onOpenChange,
}: AccessibilityDialogProps) {
  const { t } = useTranslation();
  const { preferences, setTextScale, setHighContrast, setMotion, reset } =
    useAccessibility();

  const textScaleOptions = [
    { value: "normal" as const, label: t("a11y.textNormal") },
    { value: "large" as const, label: t("a11y.textLarge") },
    { value: "xlarge" as const, label: t("a11y.textXLarge") },
  ];

  const motionOptions = [
    { value: "system" as const, label: t("a11y.motionSystem") },
    { value: "reduce" as const, label: t("a11y.motionReduce") },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("a11y.title")}</DialogTitle>
          <DialogDescription>{t("a11y.description")}</DialogDescription>
        </DialogHeader>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            {t("a11y.textSize")}
          </h2>
          <div
            aria-label={t("a11y.textSize")}
            className="grid grid-cols-3 gap-2"
            role="group"
          >
            {textScaleOptions.map((option) => (
              <Button
                aria-pressed={preferences.textScale === option.value}
                className="h-10"
                key={option.value}
                onClick={() => setTextScale(option.value)}
                type="button"
                variant={
                  preferences.textScale === option.value ? "default" : "outline"
                }
              >
                {option.label}
              </Button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            {t("a11y.display")}
          </h2>
          <Button
            aria-pressed={preferences.highContrast}
            className="h-10 justify-between"
            onClick={() => setHighContrast(!preferences.highContrast)}
            type="button"
            variant={preferences.highContrast ? "default" : "outline"}
          >
            <span>{t("a11y.contrast")}</span>
            <span className="text-xs font-medium">
              {preferences.highContrast ? t("a11y.on") : t("a11y.off")}
            </span>
          </Button>
          <p className="text-xs leading-4 text-muted-foreground">
            {t("a11y.contrastHint")}
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            {t("a11y.motion")}
          </h2>
          <div
            aria-label={t("a11y.motion")}
            className="grid grid-cols-2 gap-2"
            role="group"
          >
            {motionOptions.map((option) => (
              <Button
                aria-pressed={preferences.motion === option.value}
                className="h-10"
                key={option.value}
                onClick={() => setMotion(option.value)}
                type="button"
                variant={
                  preferences.motion === option.value ? "default" : "outline"
                }
              >
                {option.label}
              </Button>
            ))}
          </div>
        </section>

        <DialogFooter>
          <Button
            className="h-10"
            onClick={reset}
            type="button"
            variant="ghost"
          >
            {t("a11y.reset")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
