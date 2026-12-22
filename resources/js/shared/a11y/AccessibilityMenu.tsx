"use client";

import { Accessibility } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import AccessibilityDialog from "@/shared/a11y/AccessibilityDialog";
import { Button } from "@/shared/components/ui/button";

export default function AccessibilityMenu() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        aria-haspopup="dialog"
        className="a11y-pill chrome-neutral fixed bottom-4 left-4 z-40 h-11 gap-2 rounded-full px-4 shadow-lg"
        onClick={() => setOpen(true)}
        type="button"
        variant="outline"
      >
        <Accessibility aria-hidden className="size-5" />
        <span className="text-sm font-semibold">{t("a11y.open")}</span>
      </Button>
      <AccessibilityDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
