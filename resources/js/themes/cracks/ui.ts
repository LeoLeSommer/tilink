import { createTintedThemeUi } from "@/themes/kit/tintedThemeUi";
import CracksScene from "@/themes/kit/cracks/CracksScene";
import type { ThemeUi } from "@/themes/themeUiTypes";

const base = createTintedThemeUi({
  layers: ["ambience-cracks", "ambience-cracks-accent", "ambience-grain"],
  previewTexture: "theme-preview-cracks",
  profileTexture: "theme-profile-cracks",
});

const ui = {
  ...base,
  Scene: CracksScene,
} satisfies ThemeUi;

export default ui;
