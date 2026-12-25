"use client";

import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from "@dnd-kit/core";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

import type { GridCard as GridCardModel } from "@/features/home/helpers/gridLayout";
import { getWidgetDefinition } from "@/features/home/widgets/definitions";
import type { HomeWidget } from "@/features/home/widgets/types";
import WidgetRenderer from "@/features/home/widgets/WidgetRenderer";
import ThemeCardDecoration from "@/shared/components/theme/ThemeCardDecoration";

const CARD_CONTENT_INSET = 34; // 1px border + 16px padding on each side.

function ignoreWidgetChange() {}

export type GridCardProps = {
  card: GridCardModel;
  widget: HomeWidget;
  accentIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cardLabel?: string;
  cardRef?: (node: HTMLDivElement | null) => void;
  dragAttributes?: DraggableAttributes;
  dragListeners?: DraggableSyntheticListeners;
  onChangeWidget?: (widget: HomeWidget) => void;
  onWidgetFitted?: (fontSize: number) => void;
  onActivate?: (cardId: string) => void;
  onOpenOverlay?: (cardId: string) => void;
  onClickShouldIgnore?: () => boolean;
  initialWidgetFontSize?: number;
  focusUrlRequest?: number;
  editing?: boolean;
  active?: boolean;
  disabled?: boolean;
  ghost?: boolean;
  overlay?: boolean;
  overlayScale?: number;
};

export default function GridCard({
  card,
  widget,
  accentIndex,
  x,
  y,
  width,
  height,
  cardLabel,
  cardRef,
  dragAttributes,
  dragListeners,
  onChangeWidget,
  onWidgetFitted,
  onActivate,
  onOpenOverlay,
  onClickShouldIgnore,
  initialWidgetFontSize,
  focusUrlRequest,
  editing = false,
  active = false,
  disabled = false,
  ghost = false,
  overlay = false,
  overlayScale = 1,
}: GridCardProps) {
  const { t } = useTranslation();
  const cardNumber = card.id.replace("card-", "");
  const isActive = !overlay && editing && active;
  const isFullBleed = getWidgetDefinition(widget).isFullBleed(
    widget,
    card.size,
  );
  const contentInset = isFullBleed ? 0 : CARD_CONTENT_INSET;
  const contentWidth = Math.max(0, width - contentInset);
  const contentHeight = Math.max(0, height - contentInset);

  const body = (
    <div
      className={`theme-card-body flex h-full w-full overflow-hidden rounded-3xl ${
        isFullBleed ? "" : "border border-border p-4"
      } ${isActive ? "theme-card-body-active" : ""} ${
        overlay ? "theme-card-body-lifted" : ""
      }`}
    >
      <WidgetRenderer
        accessibilityLabel={t("home.widgets.text.cardLabel", {
          number: cardNumber,
        })}
        cardId={card.id}
        contentHeight={contentHeight}
        contentWidth={contentWidth}
        editing={editing}
        focusUrlRequest={focusUrlRequest}
        initialFontSize={initialWidgetFontSize}
        onChangeWidget={onChangeWidget ?? ignoreWidgetChange}
        onFittedFontSize={onWidgetFitted}
        onFocusWidget={onActivate ? () => onActivate(card.id) : undefined}
        onOpenOverlay={onOpenOverlay ? () => onOpenOverlay(card.id) : undefined}
        placeholder={t("home.widgets.text.placeholder")}
        size={card.size}
        widget={widget}
      />
    </div>
  );

  const { onKeyDown: dragKeyDown, ...dragPointerListeners } =
    dragListeners ?? {};

  const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    dragKeyDown?.(event);

    if (
      event.defaultPrevented ||
      event.key !== "Enter" ||
      event.target !== event.currentTarget ||
      !editing ||
      !onActivate
    ) {
      return;
    }

    event.preventDefault();
    onActivate(card.id);
  };

  return (
    <div
      {...dragAttributes}
      {...dragPointerListeners}
      aria-label={dragAttributes ? cardLabel : undefined}
      className={`theme-card absolute left-0 top-0 rounded-3xl bg-card focus-visible:outline-2 focus-visible:outline-ring ${
        overlay ? "pointer-events-none z-50 shadow-2xl" : "shadow-sm"
      } ${disabled ? "pointer-events-none" : ""}`}
      data-accent={accentIndex}
      onClick={editing && onActivate ? () => onActivate(card.id) : undefined}
      onClickCapture={(event) => {
        if (onClickShouldIgnore?.()) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onFocusCapture={
        editing && onActivate ? () => onActivate(card.id) : undefined
      }
      onKeyDown={dragListeners ? handleCardKeyDown : undefined}
      ref={cardRef}
      style={
        overlay
          ? {
              width,
              height,
              transform: `scale(${overlayScale})`,
              transformOrigin: "top left",
              touchAction: "none",
            }
          : {
              width,
              height,
              transform: `translate(${x}px, ${y}px)`,
              transformOrigin: "top left",
              transition: ghost
                ? "none"
                : "transform 200ms ease-out, width 200ms ease-out, height 200ms ease-out",
              touchAction: editing ? "none" : "auto",
              // Stay focusable while hidden: visibility:hidden blurs the card and
              // breaks dnd-kit's keyboard focus restore after a drop.
              opacity: ghost ? 0 : 1,
            }
      }
    >
      <ThemeCardDecoration accentIndex={accentIndex} />

      {body}

      {!overlay && editing && active ? (
        <span
          aria-hidden
          className="theme-card-active pointer-events-none absolute inset-0 rounded-3xl border-2 border-primary"
        />
      ) : null}
    </div>
  );
}
