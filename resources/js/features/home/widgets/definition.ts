import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";

import type { CardSize } from "@/features/home/helpers/gridLayout";
import type { HomeWidget } from "@/features/home/widgets/types";

export type WidgetBodyProps<T extends HomeWidget> = {
  cardId: string;
  widget: T;
  size: CardSize;
  editing: boolean;
  contentWidth: number;
  contentHeight: number;
  accessibilityLabel: string;
  placeholder: string;
  initialFontSize?: number;
  focusUrlRequest?: number;
  onChange: (widget: T) => void;
  onFocus?: () => void;
  onFittedFontSize?: (fontSize: number) => void;
  onOpenOverlay?: (selection?: number) => void;
};

export type WidgetToolbarActionsProps<T extends HomeWidget> = {
  widget: T;
  size: CardSize;
  onChange: (widget: T) => void;
  onOpenUrlEditor: () => void;
  onRequestFocusUrl: () => void;
  onOpenOverlay: () => void;
};

export type WidgetUrlEditorProps<T extends HomeWidget> = {
  widget: T;
  onChange: (widget: T) => void;
  onClose: () => void;
};

export type WidgetOverlayProps<T extends HomeWidget> = {
  widget: T;
  onChange: (widget: T) => void;
  onClose: () => void;
  initialSelection?: number;
};

export type WidgetModel<T extends HomeWidget> = {
  type: T["type"];
  sizes: readonly CardSize[];
  defaultSize?: CardSize;
  toolbarWidth: number;
  add: { labelKey: string; hintKey: string };
  createData: () => T;
  equals: (first: T, second: T) => boolean;
  normalize: (widget: T) => T;
  validate: (value: Record<string, unknown>) => value is T;
  isFullBleed: (widget: T, size: CardSize) => boolean;
  focusOnCreate?: boolean;
  autoOpenUrlEditor?: (widget: T, size: CardSize) => boolean;
};

export type WidgetDefinition<T extends HomeWidget> = WidgetModel<T> & {
  Icon: LucideIcon;
  Body: ComponentType<WidgetBodyProps<T>>;
  ToolbarActions?: ComponentType<WidgetToolbarActionsProps<T>>;
  UrlEditor?: ComponentType<WidgetUrlEditorProps<T>>;
  Overlay?: ComponentType<WidgetOverlayProps<T>>;
  getInstanceKey?: (widget: T) => string;
};
