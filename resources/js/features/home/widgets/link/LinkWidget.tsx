"use client";

import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import type { WidgetBodyProps } from "@/features/home/widgets/definition";
import {
  getLinkHost,
  getLinkLabel,
  normalizeLinkUrl,
} from "@/features/home/widgets/link/link";
import LinkIcon from "@/features/home/widgets/link/LinkIcon";
import type { LinkWidgetData } from "@/features/home/widgets/link/types";
import { usePageDocument } from "@/shared/page/PageDocumentProvider";

const FALLBACK_ICON_SIZE = 44;
const SQUARE_ICON_RATIO = 0.5;
const LABEL_MAX_LINES = 3;
const LABEL_LINE_HEIGHT = 24;

export type LinkWidgetProps = WidgetBodyProps<LinkWidgetData>;

export default function LinkWidget({
  cardId,
  widget,
  size,
  editing,
  focusUrlRequest,
  onChange,
  onFocus,
  onOpenOverlay,
  contentWidth,
  contentHeight,
}: LinkWidgetProps) {
  const { t } = useTranslation();
  const { slug, fieldErrors } = usePageDocument();
  const urlRef = useRef<HTMLInputElement>(null);
  const labelRef = useRef<HTMLTextAreaElement>(null);
  const labelWidthRef = useRef(-1);
  const url = normalizeLinkUrl(widget.url);
  const host = getLinkHost(widget.url);
  const label = getLinkLabel(widget);
  const isEmpty = url === "";
  const shortSide = Math.min(contentWidth, contentHeight);
  const isWide = size === "4x2";
  const isTall = size === "2x4";
  const isSquare = size === "2x2";
  const isIconOnly = size === "1x1";
  const allowsMultilineLabel = isWide || isTall;
  const iconSize =
    shortSide > 0
      ? isSquare
        ? shortSide * SQUARE_ICON_RATIO
        : shortSide
      : FALLBACK_ICON_SIZE;
  const urlError = fieldErrors[`widgets.${cardId}.url`] ? true : false;
  const urlErrorId = `link-url-error-${cardId}`;

  useEffect(() => {
    if (focusUrlRequest === undefined) {
      return;
    }

    urlRef.current?.focus();
  }, [focusUrlRequest]);

  useEffect(() => {
    if (urlError) {
      urlRef.current?.focus();
    }
  }, [fieldErrors, urlError]);

  const resizeLabel = useCallback(() => {
    const element = labelRef.current;

    if (!element) {
      return;
    }

    element.style.height = "auto";
    element.style.height = `${Math.min(
      element.scrollHeight,
      LABEL_LINE_HEIGHT * LABEL_MAX_LINES,
    )}px`;
  }, []);

  useEffect(() => {
    if (!editing || !allowsMultilineLabel) {
      return;
    }

    const element = labelRef.current;

    if (!element) {
      return;
    }

    resizeLabel();
    labelWidthRef.current = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === labelWidthRef.current) {
        return;
      }

      labelWidthRef.current = element.clientWidth;
      resizeLabel();
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [allowsMultilineLabel, editing, resizeLabel, widget.label]);

  const icon = (
    <LinkIcon fill={size === "1x1"} size={iconSize} widget={widget} />
  );
  const iconElement =
    editing && onOpenOverlay && size !== "1x1" ? (
      <button
        aria-label={t("home.widgets.link.imageLabel")}
        className="transition active:opacity-60"
        onClick={onOpenOverlay}
        type="button"
      >
        {icon}
      </button>
    ) : (
      icon
    );

  const arrow = !isEmpty ? (
    <span aria-hidden className="text-lg font-semibold text-muted-foreground">
      ↗
    </span>
  ) : null;

  const textBlock = editing ? (
    <div className="flex flex-col gap-1">
      {allowsMultilineLabel ? (
        <textarea
          ref={labelRef}
          aria-label={t("home.widgets.link.titleLabel")}
          className="w-full resize-none overflow-y-auto rounded-md bg-transparent p-0 text-base font-semibold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          onChange={(event) =>
            onChange({ ...widget, label: event.target.value })
          }
          onFocus={onFocus}
          placeholder={t("home.widgets.link.titlePlaceholder")}
          rows={1}
          value={widget.label}
        />
      ) : (
        <input
          aria-label={t("home.widgets.link.titleLabel")}
          className="w-full rounded-md bg-transparent p-0 text-base font-semibold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          onChange={(event) =>
            onChange({ ...widget, label: event.target.value })
          }
          onFocus={onFocus}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              urlRef.current?.focus();
            }
          }}
          placeholder={t("home.widgets.link.titlePlaceholder")}
          type="text"
          value={widget.label}
        />
      )}

      <input
        ref={urlRef}
        aria-describedby={urlError ? urlErrorId : undefined}
        aria-invalid={urlError ? true : undefined}
        aria-label={t("home.widgets.link.urlLabel")}
        autoCapitalize="off"
        autoCorrect="off"
        className={`w-full rounded-md bg-transparent p-0 text-xs font-medium placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${
          urlError ? "text-destructive" : "text-muted-foreground"
        }`}
        onChange={(event) => onChange({ ...widget, url: event.target.value })}
        onFocus={onFocus}
        placeholder={t("home.widgets.link.urlPlaceholder")}
        spellCheck={false}
        type="url"
        value={widget.url}
      />

      {urlError ? (
        <p className="text-xs text-destructive" id={urlErrorId}>
          {t("home.widgets.link.urlInvalid")}
        </p>
      ) : null}
    </div>
  ) : isEmpty ? (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-semibold text-muted-foreground">
        {t("home.widgets.link.empty")}
      </span>
      <span className="text-xs text-muted-foreground">
        {t("home.widgets.link.emptyHint")}
      </span>
    </div>
  ) : (
    <div className="flex flex-col gap-1">
      <span
        className={`text-base font-semibold text-foreground ${
          allowsMultilineLabel ? "line-clamp-3" : "truncate"
        }`}
      >
        {label}
      </span>
      {host !== "" && host !== label ? (
        <span className="truncate text-xs font-medium text-muted-foreground">
          {host}
        </span>
      ) : null}
    </div>
  );

  const body = isIconOnly ? (
    <div className="flex flex-1 items-center justify-center">{iconElement}</div>
  ) : isWide ? (
    <div className="flex flex-1 items-stretch gap-3">
      {iconElement}
      <div className="flex flex-1 flex-col justify-center">{textBlock}</div>
    </div>
  ) : isTall ? (
    <div className="flex flex-1 flex-col justify-between gap-2">
      {iconElement}
      {textBlock}
    </div>
  ) : (
    <div className="flex flex-1 flex-col justify-between gap-2">
      <div className="flex items-start justify-between">
        {iconElement}
        {arrow}
      </div>
      {textBlock}
    </div>
  );

  if (editing || isEmpty) {
    return body;
  }

  return (
    <a
      aria-label={t("home.widgets.link.open", { name: label })}
      className="flex h-full w-full flex-1 text-left transition active:opacity-60"
      href={`/out/${encodeURIComponent(slug)}/${encodeURIComponent(cardId)}`}
      rel="noopener noreferrer"
      target="_blank"
    >
      {body}
      <span className="sr-only">
        {t("home.widgets.link.open", { name: label })}
      </span>
    </a>
  );
}
