"use client";

import { Link } from "@inertiajs/react";
import { Images, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

import { GALLERY_FREE_IMAGES } from "@/features/home/widgets/gallery/carousel";
import type { GalleryWidgetData } from "@/features/home/widgets/gallery/types";
import type { WidgetToolbarActionsProps } from "@/features/home/widgets/definition";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";
import usePremium from "@/shared/hooks/usePremium";

export default function GalleryToolbarActions({
  widget,
  onOpenOverlay,
}: WidgetToolbarActionsProps<GalleryWidgetData>) {
  const { t } = useTranslation();
  const premium = usePremium();
  const locked = !premium && widget.images.length > GALLERY_FREE_IMAGES;

  return (
    <>
      <Separator className="mx-1 h-6" orientation="vertical" />
      <div className="flex flex-1 items-center justify-end gap-1">
        {locked ? (
          <Link
            className="flex shrink-0 items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-xs font-medium text-muted-foreground"
            href="/premium"
          >
            <Lock aria-hidden className="size-3" />
            {t("home.widgets.common.premiumLabel")}
          </Link>
        ) : null}
        <Button
          aria-label={t("home.widgets.gallery.editImages")}
          disabled={locked}
          onClick={onOpenOverlay}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Images />
        </Button>
      </div>
    </>
  );
}
