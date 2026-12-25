import type { ComponentType } from "react";

import type { ThemeColors, ThemeId, ThemeMode, TintId } from "./themeTokens";

export type ThemeSlotContext = {
  colors: ThemeColors;
  mode: ThemeMode;
  themeId: ThemeId;
};

export type ThemeSceneProps = ThemeSlotContext & {
  contained: boolean;
  compact: boolean;
};

export type ThemePreviewProps = ThemeSlotContext & {
  tintId?: TintId;
};

export type ThemeProfileDecorationProps = ThemeSlotContext;

export type ThemeCardDecorationProps = ThemeSlotContext & {
  accentIndex: number;
};

export type ThemeUi = {
  Scene?: ComponentType<ThemeSceneProps>;
  Foreground?: ComponentType<ThemeSceneProps>;
  Preview: ComponentType<ThemePreviewProps>;
  ProfileDecoration?: ComponentType<ThemeProfileDecorationProps>;
  CardDecoration?: ComponentType<ThemeCardDecorationProps>;
};
