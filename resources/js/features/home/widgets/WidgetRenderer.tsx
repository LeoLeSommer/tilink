"use client";

import type { CardSize } from "@/features/home/helpers/gridLayout";
import { getWidgetDefinition } from "@/features/home/widgets/definitions";
import type { HomeWidget } from "@/features/home/widgets/types";

export type WidgetRendererProps = {
  cardId: string;
  widget: HomeWidget;
  size: CardSize;
  editing: boolean;
  onChangeWidget: (widget: HomeWidget) => void;
  onFocusWidget?: () => void;
  onFittedFontSize?: (fontSize: number) => void;
  onOpenOverlay?: (selection?: number) => void;
  focusUrlRequest?: number;
  initialFontSize?: number;
  accessibilityLabel: string;
  placeholder: string;
  contentWidth: number;
  contentHeight: number;
};

export default function WidgetRenderer({
  cardId,
  widget,
  size,
  editing,
  onChangeWidget,
  onFocusWidget,
  onFittedFontSize,
  onOpenOverlay,
  focusUrlRequest,
  initialFontSize,
  accessibilityLabel,
  placeholder,
  contentWidth,
  contentHeight,
}: WidgetRendererProps) {
  const definition = getWidgetDefinition(widget);
  const Body = definition.Body;

  return (
    <Body
      accessibilityLabel={accessibilityLabel}
      cardId={cardId}
      contentHeight={contentHeight}
      contentWidth={contentWidth}
      editing={editing}
      focusUrlRequest={focusUrlRequest}
      initialFontSize={initialFontSize}
      key={definition.getInstanceKey?.(widget)}
      onChange={onChangeWidget}
      onFittedFontSize={onFittedFontSize}
      onFocus={onFocusWidget}
      onOpenOverlay={onOpenOverlay}
      placeholder={placeholder}
      size={size}
      widget={widget}
    />
  );
}
