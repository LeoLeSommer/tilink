import type { ThemeUi } from "@/themes/themeUiTypes";

import SakuraCardDecoration from "./CardDecoration";
import SakuraForeground from "./Foreground";
import SakuraPreview from "./Preview";
import SakuraProfileDecoration from "./ProfileDecoration";
import SakuraScene from "./Scene";

const ui = {
  Scene: SakuraScene,
  Foreground: SakuraForeground,
  Preview: SakuraPreview,
  ProfileDecoration: SakuraProfileDecoration,
  CardDecoration: SakuraCardDecoration,
} satisfies ThemeUi;

export default ui;
