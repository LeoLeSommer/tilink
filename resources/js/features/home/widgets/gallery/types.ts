export type GalleryWidgetData = {
  type: "gallery";
  images: string[];
  alts?: Record<string, string>;
};
