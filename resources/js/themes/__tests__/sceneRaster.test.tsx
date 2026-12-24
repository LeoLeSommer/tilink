import { renderToStaticMarkup } from "react-dom/server";

import HippieScene from "@/themes/hippie/Scene";
import PopPunkScene from "@/themes/pop-punk/Scene";
import { resolveThemeColors } from "@/themes/themeTokens";
import { HIPPIE_VISUALS } from "@/themes/hippie/visuals";
import { POP_PUNK_VISUALS } from "@/themes/pop-punk/visuals";

function renderScene(
  Scene: typeof HippieScene | typeof PopPunkScene,
  themeId: "hippie" | "pop-punk",
  compact = false,
): string {
  return renderToStaticMarkup(
    <Scene
      colors={resolveThemeColors(themeId)}
      compact={compact}
      contained={false}
      mode={themeId === "hippie" ? "light" : "dark"}
      themeId={themeId}
    />,
  );
}

describe("theme scenes", () => {
  it("rasterizes pop-punk symbols as svg images", () => {
    const markup = renderScene(PopPunkScene, "pop-punk");

    expect(markup.match(/<img /g)).toHaveLength(
      POP_PUNK_VISUALS.symbols.length,
    );
    expect(markup).toContain("data:image/svg+xml");
    expect(markup).not.toContain("<svg");
    expect(markup).toContain("cracks-scene");
    expect(markup).toContain("ambience-cracks");
    expect(markup).toContain("ambience-cracks-accent");
    expect(markup).toContain("ambience-grain");
    expect(markup).toContain("cracks-canvas");
  });

  it("rasterizes hippie symbols as svg images", () => {
    const markup = renderScene(HippieScene, "hippie");

    expect(markup.match(/<img /g)).toHaveLength(HIPPIE_VISUALS.symbols.length);
    expect(markup).toContain("data:image/svg+xml");
    expect(markup).not.toContain("<svg");
  });

  it("keeps half the symbols in compact mode", () => {
    const markup = renderScene(HippieScene, "hippie", true);

    expect(markup.match(/<img /g)).toHaveLength(
      Math.ceil(HIPPIE_VISUALS.symbols.length / 2),
    );
  });
});
