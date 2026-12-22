import type { WidgetModel } from "@/features/home/widgets/definition";
import type { ImageWidgetData } from "@/features/home/widgets/image/types";

const IMAGE_CARD_SIZES = ["2x2", "2x4", "4x2", "4x4"] as const;

export const imageModel: WidgetModel<ImageWidgetData> = {
  type: "image",
  sizes: IMAGE_CARD_SIZES,
  toolbarWidth: 244,
  add: {
    labelKey: "home.widgets.image.addLabel",
    hintKey: "home.widgets.image.addHint",
  },
  createData: () => ({
    type: "image",
    uri: "",
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    aspectRatio: 1,
  }),
  equals: (first, second) =>
    first.uri === second.uri &&
    first.scale === second.scale &&
    first.offsetX === second.offsetX &&
    first.offsetY === second.offsetY &&
    first.aspectRatio === second.aspectRatio &&
    (first.alt ?? "") === (second.alt ?? ""),
  normalize: (widget) => {
    const alt = widget.alt?.trim();

    if ((alt ?? "") === (widget.alt ?? "")) {
      return widget;
    }

    if (!alt) {
      const next = { ...widget };

      delete next.alt;

      return next;
    }

    return { ...widget, alt };
  },
  validate: (value): value is ImageWidgetData =>
    value.type === "image" &&
    typeof value.uri === "string" &&
    typeof value.scale === "number" &&
    Number.isFinite(value.scale) &&
    typeof value.offsetX === "number" &&
    Number.isFinite(value.offsetX) &&
    typeof value.offsetY === "number" &&
    Number.isFinite(value.offsetY) &&
    typeof value.aspectRatio === "number" &&
    Number.isFinite(value.aspectRatio) &&
    value.aspectRatio > 0 &&
    (value.alt === undefined || typeof value.alt === "string"),
  isFullBleed: () => true,
};
