"use client";

import { ImagePlus, Music, Pencil, Upload, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { MUSIC_TEXT_MAX_LENGTH } from "@/features/home/widgets/music/model";
import { pickMusicCoverAsync } from "@/features/home/widgets/music/picker";
import type { MusicWidgetData } from "@/features/home/widgets/music/types";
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
import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type MusicDetailsDialogProps = {
  widget: MusicWidgetData;
  onChange: (widget: MusicWidgetData) => void;
};

function CoverPreview({ uri }: { uri: string | undefined }) {
  const { url, loading } = useMediaUrl(uri);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const showImage = !loading && url !== "" && errorUrl !== url;

  if (showImage) {
    return (
      <img
        alt=""
        className="h-full w-full object-cover"
        draggable={false}
        onError={() => setErrorUrl(url)}
        src={url}
      />
    );
  }

  return (
    <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 to-muted">
      <Music
        aria-hidden
        className="size-7 text-muted-foreground"
        strokeWidth={1.8}
      />
    </span>
  );
}

export function MusicDetailsForm({
  widget,
  onApply,
  onCancel,
}: {
  widget: MusicWidgetData;
  onApply: (widget: MusicWidgetData) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(widget.title ?? "");
  const [artist, setArtist] = useState(widget.artist ?? "");
  const [cover, setCover] = useState<string | undefined>(widget.cover);

  const handlePickCover = async () => {
    try {
      const picked = await pickMusicCoverAsync();

      if (picked) {
        setCover(picked.uri);
      }
    } catch {
      // Keep the current cover when the picker cannot open.
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmedTitle = title.trim();
        const trimmedArtist = artist.trim();

        onApply({
          ...widget,
          title: trimmedTitle === "" ? undefined : trimmedTitle,
          artist: trimmedArtist === "" ? undefined : trimmedArtist,
          cover,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{t("home.widgets.music.detailsTitle")}</DialogTitle>
        <DialogDescription>
          {t("home.widgets.music.detailsDescription")}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <Label htmlFor="music-title">
          {t("home.widgets.music.titleLabel")}
        </Label>
        <Input
          autoComplete="off"
          id="music-title"
          maxLength={MUSIC_TEXT_MAX_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("home.widgets.music.titlePlaceholder")}
          value={title}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="music-artist">
          {t("home.widgets.music.artistLabel")}
        </Label>
        <Input
          autoComplete="off"
          id="music-artist"
          maxLength={MUSIC_TEXT_MAX_LENGTH}
          onChange={(event) => setArtist(event.target.value)}
          placeholder={t("home.widgets.music.artistPlaceholder")}
          value={artist}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="music-cover-pick">
          {t("home.widgets.music.coverLabel")}
        </Label>
        <div className="flex items-center gap-3">
          <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
            <CoverPreview uri={cover} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
            <Button
              id="music-cover-pick"
              onClick={() => void handlePickCover()}
              size="sm"
              type="button"
              variant="outline"
            >
              {cover ? <Upload /> : <ImagePlus />}
              {cover
                ? t("home.widgets.music.replaceCover")
                : t("home.widgets.music.pickCover")}
            </Button>
            {cover ? (
              <Button
                className="text-muted-foreground"
                onClick={() => setCover(undefined)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <X />
                {t("home.widgets.music.removeCover")}
              </Button>
            ) : null}
          </div>
        </div>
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

export default function MusicDetailsDialog({
  widget,
  onChange,
}: MusicDetailsDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger
        render={
          <Button
            aria-label={t("home.widgets.music.editDetails")}
            disabled={widget.uri === ""}
            size="icon-sm"
            type="button"
            variant="ghost"
          />
        }
      >
        <Pencil />
      </DialogTrigger>

      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
        showCloseButton={false}
      >
        {open ? (
          <MusicDetailsForm
            onApply={(next) => {
              onChange(next);
              setOpen(false);
            }}
            onCancel={() => setOpen(false)}
            widget={widget}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
