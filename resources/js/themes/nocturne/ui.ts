import type { ThemeUi } from "@/themes/themeUiTypes";

import NocturnePreview from "./Preview";
import NocturneProfileDecoration from "./ProfileDecoration";
import NocturneScene from "./scene/NocturneScene";

const ui = {
  Scene: NocturneScene,
  Preview: NocturnePreview,
  ProfileDecoration: NocturneProfileDecoration,
} satisfies ThemeUi;

export default ui;
