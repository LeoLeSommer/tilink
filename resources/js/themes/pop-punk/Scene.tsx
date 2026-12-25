"use client";

import CracksScene from "@/themes/kit/cracks/CracksScene";
import SymbolCloud from "@/themes/kit/SymbolCloud";
import { symbolImageUrl } from "@/themes/kit/symbolImage";
import { POP_PUNK_SCHEMES } from "@/themes/pop-punk/palette";
import PopPunkSymbolIcon from "@/themes/pop-punk/PopPunkSymbolIcon";
import { POP_PUNK_VISUALS } from "@/themes/pop-punk/visuals";
import type { ThemeSceneProps } from "@/themes/themeUiTypes";

export default function PopPunkScene(props: ThemeSceneProps) {
  const { compact } = props;

  return (
    <>
      <CracksScene {...props} />

      <SymbolCloud
        compact={compact}
        glyphImage={(symbol) =>
          symbolImageUrl(
            `${symbol.kind}:${symbol.scheme}`,
            <PopPunkSymbolIcon
              kind={symbol.kind}
              palette={POP_PUNK_SCHEMES[symbol.scheme]}
            />,
          )
        }
        motionClassName={(symbol) => `theme-pop-${symbol.motion ?? "drift"}`}
        symbols={POP_PUNK_VISUALS.symbols}
      />
    </>
  );
}
