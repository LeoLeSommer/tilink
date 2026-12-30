"use client";

import { cn } from "cn";
import { Music } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import useMediaUrl from "@/shared/hooks/useMediaUrl";

export type MusicCoverProps = {
  uri?: string;
  className?: string;
  iconClassName?: string;
};

/**
 * Renders the cover only once it has loaded so a broken URL never paints the
 * browser broken-image glyph; the fallback tile stays visible underneath.
 */
export default function MusicCover({
  uri,
  className,
  iconClassName,
}: MusicCoverProps) {
  const { url, loading } = useMediaUrl(uri);
  const imgRef = useRef<HTMLImageElement>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasUrl = !loading && url !== "";
  const failed = hasUrl && failedUrl === url;
  const loaded = hasUrl && !failed && loadedUrl === url;

  useEffect(() => {
    if (!hasUrl || failed) {
      return;
    }

    const img = imgRef.current;

    if (!img || !img.complete) {
      return;
    }

    if (img.naturalWidth > 0) {
      setLoadedUrl(url);
    } else {
      setFailedUrl(url);
    }
  }, [failed, hasUrl, url]);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-gradient-to-br from-primary/15 to-muted",
        className,
      )}
    >
      <span className="flex h-full w-full items-center justify-center">
        <Music aria-hidden className={iconClassName} strokeWidth={1.8} />
      </span>
      {hasUrl && !failed ? (
        <img
          alt=""
          className={cn(
            "absolute inset-0 h-full w-full object-cover",
            loaded ? "opacity-100" : "opacity-0",
          )}
          draggable={false}
          onError={() => setFailedUrl(url)}
          onLoad={() => setLoadedUrl(url)}
          ref={imgRef}
          src={url}
        />
      ) : null}
    </div>
  );
}
