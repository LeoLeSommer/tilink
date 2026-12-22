import { GALLERY_MAX_IMAGES } from "@/features/home/widgets/gallery/carousel";
import type { GalleryWidgetData } from "@/features/home/widgets/gallery/types";
import type { WidgetModel } from "@/features/home/widgets/definition";

const GALLERY_CARD_SIZES = ["2x2", "4x2", "4x4"] as const;

function normalizedAlts(
  alts: Record<string, string> | undefined,
): Record<string, string> | undefined {
  if (!alts) {
    return undefined;
  }

  const next: Record<string, string> = {};

  for (const [uri, alt] of Object.entries(alts)) {
    const trimmed = alt.trim();

    if (trimmed !== "") {
      next[uri] = trimmed;
    }
  }

  return Object.keys(next).length > 0 ? next : undefined;
}

function altsEqual(
  first: Record<string, string> | undefined,
  second: Record<string, string> | undefined,
): boolean {
  if (!first && !second) {
    return true;
  }

  const firstEntries = Object.entries(first ?? {});
  const secondMap = second ?? {};

  return (
    firstEntries.length === Object.keys(secondMap).length &&
    firstEntries.every(([uri, alt]) => secondMap[uri] === alt)
  );
}

export const galleryModel: WidgetModel<GalleryWidgetData> = {
  type: "gallery",
  sizes: GALLERY_CARD_SIZES,
  defaultSize: "2x2",
  toolbarWidth: 252,
  add: {
    labelKey: "home.widgets.gallery.addLabel",
    hintKey: "home.widgets.gallery.addHint",
  },
  createData: () => ({ type: "gallery", images: [] }),
  equals: (first, second) =>
    first.images.length === second.images.length &&
    first.images.every((image, index) => image === second.images[index]) &&
    altsEqual(first.alts, second.alts),
  normalize: (widget) => {
    const images = widget.images
      .map((image) => image.trim())
      .filter((image) => image !== "");
    const alts = normalizedAlts(widget.alts);

    if (
      images.length === widget.images.length &&
      images.every((image, index) => image === widget.images[index]) &&
      altsEqual(alts, widget.alts)
    ) {
      return widget;
    }

    const next: GalleryWidgetData = { ...widget, images };

    if (alts) {
      next.alts = alts;
    } else {
      delete next.alts;
    }

    return next;
  },
  validate: (value): value is GalleryWidgetData =>
    value.type === "gallery" &&
    Array.isArray(value.images) &&
    value.images.length <= GALLERY_MAX_IMAGES &&
    value.images.every(
      (image) => typeof image === "string" && image.trim() !== "",
    ) &&
    (value.alts === undefined ||
      (typeof value.alts === "object" &&
        value.alts !== null &&
        !Array.isArray(value.alts) &&
        Object.values(value.alts).every((alt) => typeof alt === "string"))),
  isFullBleed: () => true,
};
