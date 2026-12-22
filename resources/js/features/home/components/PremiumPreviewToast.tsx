"use client";

import { Link } from "@inertiajs/react";
import { Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  createPreviewToastTimer,
  isPreviewToastVisible,
  previewToastKey,
  type PreviewToastTimer,
} from "@/features/home/helpers/previewToast";
import usePresence from "@/shared/hooks/usePresence";
import useTheme from "@/shared/hooks/useTheme";

export type PremiumPreviewToastProps = {
  insetRight?: number;
};

export default function PremiumPreviewToast({
  insetRight = 0,
}: PremiumPreviewToastProps) {
  const { t } = useTranslation();
  const { previewThemeId, previewWallpaper, clearPreview } = useTheme();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<PreviewToastTimer | null>(null);
  const key = previewToastKey(previewThemeId, previewWallpaper);
  const active = isPreviewToastVisible(key, dismissedKey);
  const present = usePresence(active, 180);

  useEffect(() => {
    timerRef.current?.cancel();
    timerRef.current = null;

    if (key === null) {
      setDismissedKey(null);
      return;
    }

    const timer = createPreviewToastTimer((expiredKey) => {
      setDismissedKey(expiredKey);
    });
    timerRef.current = timer;

    return () => {
      timer.cancel();

      if (timerRef.current === timer) {
        timerRef.current = null;
      }
    };
  }, [key]);

  useEffect(() => {
    if (key === null) {
      return;
    }

    if (paused) {
      timerRef.current?.cancel();
      return;
    }

    timerRef.current?.arm(key);
  }, [key, paused]);

  useEffect(() => {
    if (!active) {
      setEntered(false);
      return;
    }

    const frame = requestAnimationFrame(() => setEntered(true));

    return () => cancelAnimationFrame(frame);
  }, [active]);

  if (!present) {
    return null;
  }

  const dismiss = () => {
    timerRef.current?.cancel();
    clearPreview();
  };

  return (
    <div
      className="pointer-events-none fixed top-3 z-50"
      style={{ left: 0, right: insetRight }}
    >
      <div
        className="premium-preview-toast chrome-neutral pointer-events-auto absolute left-1/2 flex max-w-[calc(100%-20px)] items-center gap-2 rounded-full"
        data-state={active && entered ? "in" : "out"}
        onBlur={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        role="status"
      >
        <Sparkles aria-hidden className="size-3 shrink-0" />

        <span className="truncate text-xs font-medium">
          {t("theme.previewBanner")}
        </span>

        <Link
          className="premium-preview-toast-cta flex h-7 shrink-0 items-center rounded-full px-3 text-xs font-semibold"
          href="/premium"
        >
          {t("theme.previewUnlock", { price: t("premium.price.monthly") })}
        </Link>

        <button
          aria-label={t("theme.previewToastDismiss")}
          className="premium-preview-toast-close grid size-[26px] shrink-0 place-items-center rounded-full"
          onClick={dismiss}
          type="button"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
