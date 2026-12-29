import type { ThemeUi } from "@/themes/themeUiTypes";

import NocturneCardDecoration from "./CardDecoration";
import NocturnePreview from "./Preview";
import NocturneProfileDecoration from "./ProfileDecoration";
import NocturneScene from "./scene/NocturneScene";

const ui = {
  Scene: NocturneScene,
  Preview: NocturnePreview,
  ProfileDecoration: NocturneProfileDecoration,
  CardDecoration: NocturneCardDecoration,
} satisfies ThemeUi;

export default ui;
