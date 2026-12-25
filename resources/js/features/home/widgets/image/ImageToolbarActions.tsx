"use client";

import { Captions } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetToolbarActionsProps } from "@/features/home/widgets/definition";
import type { ImageWidgetData } from "@/features/home/widgets/image/types";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Separator } from "@/shared/components/ui/separator";

const DESCRIPTION_MAX_LENGTH = 200;

export type ImageDescriptionFormProps = {
  initialAlt: string;
  onCancel: () => void;
  onSave: (alt: string | undefined) => void;
};

function ImageDescriptionForm({
  initialAlt,
  onCancel,
  onSave,
}: ImageDescriptionFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initialAlt);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = draft.trim();

        onSave(trimmed === "" ? undefined : trimmed);
      }}
    >
      <DialogHeader>
        <DialogTitle>{t("home.widgets.image.descriptionLabel")}</DialogTitle>
        <DialogDescription>
          {t("home.widgets.image.descriptionHint")}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <Label htmlFor="image-description">
          {t("home.widgets.image.descriptionLabel")}
        </Label>
        <Input
          autoComplete="off"
          id="image-description"
          maxLength={DESCRIPTION_MAX_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t("home.widgets.image.descriptionPlaceholder")}
          value={draft}
        />
      </div>

      <DialogFooter>
        <Button onClick={onCancel} type="button" variant="outline">
          {t("home.widgets.common.cancel")}
        </Button>
        <Button type="submit">{t("home.widgets.common.save")}</Button>
      </DialogFooter>
    </form>
  );
}

export default function ImageToolbarActions({
  widget,
  onChange,
}: WidgetToolbarActionsProps<ImageWidgetData>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Separator className="mx-1 h-6" orientation="vertical" />
      <div className="flex flex-1 items-center justify-end gap-1">
        <Dialog onOpenChange={setOpen} open={open}>
          <DialogTrigger
            render={
              <Button
                aria-label={t("home.widgets.image.editDescription")}
                size="icon-sm"
                type="button"
                variant="ghost"
              />
            }
          >
            <Captions />
          </DialogTrigger>

          <DialogContent showCloseButton={false}>
            <ImageDescriptionForm
              initialAlt={widget.alt ?? ""}
              onCancel={() => setOpen(false)}
              onSave={(alt) => {
                onChange({ ...widget, alt });
                setOpen(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
