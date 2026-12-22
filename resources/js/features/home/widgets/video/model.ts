import type { WidgetModel } from "@/features/home/widgets/definition";
import type { VideoWidgetData } from "@/features/home/widgets/video/types";

const VIDEO_CARD_SIZES = ["2x2", "4x2", "4x4"] as const;

export const videoModel: WidgetModel<VideoWidgetData> = {
  type: "video",
  sizes: VIDEO_CARD_SIZES,
  toolbarWidth: 280,
  add: {
    labelKey: "home.widgets.video.addLabel",
    hintKey: "home.widgets.video.addHint",
  },
  createData: () => ({ type: "video", uri: "", loop: false }),
  equals: (first, second) =>
    first.uri === second.uri &&
    (first.loop ?? false) === (second.loop ?? false) &&
    (first.captions ?? "") === (second.captions ?? ""),
  normalize: (widget) => {
    const captions = widget.captions?.trim();

    if ((captions ?? "") === (widget.captions ?? "")) {
      return widget;
    }

    if (!captions) {
      const next = { ...widget };

      delete next.captions;

      return next;
    }

    return { ...widget, captions };
  },
  validate: (value): value is VideoWidgetData =>
    value.type === "video" &&
    typeof value.uri === "string" &&
    (value.loop === undefined || typeof value.loop === "boolean") &&
    (value.captions === undefined || typeof value.captions === "string"),
  isFullBleed: () => true,
};
