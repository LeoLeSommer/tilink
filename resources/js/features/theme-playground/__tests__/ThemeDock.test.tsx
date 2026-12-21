import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  INITIAL_DEMO_STATE,
  ThemeDock,
  resolveDemoState,
} from "@/features/theme-playground";
import I18nProvider from "@/shared/components/I18nProvider";

function buttonTag(markup: string, attribute: string): string {
  const match = markup.match(new RegExp(`<button[^>]*${attribute}[^>]*>`));

  expect(match, attribute).not.toBeNull();

  return match![0];
}

function tintButtons(markup: string): string[] {
  return Array.from(
    markup.matchAll(/<button[^>]*data-landing-tint="[^"]+"[^>]*>/g),
    (match) => match[0],
  );
}

function renderDock(
  themeId: "hippie" | "basic" | "cloud" | "sakura" | "pool" | "aquarelle",
): string {
  const resolved = resolveDemoState({ ...INITIAL_DEMO_STATE, themeId });

  return renderToStaticMarkup(
    <I18nProvider locale="en">
      <ThemeDock
        activeTintId={resolved.resolvedTint.tintId}
        backgroundOnly={false}
        fixedMode={resolved.fixedMode}
        hue={resolved.resolvedTint.hue}
        onSelectHue={vi.fn()}
        onSelectMode={vi.fn()}
        onSelectTheme={vi.fn()}
        onSelectTint={vi.fn()}
        onToggleBackground={vi.fn()}
        resolvedMode={resolved.resolvedMode}
        themeId={themeId}
        tintable={resolved.tintable}
      />
    </I18nProvider>,
  );
}

describe("ThemeDock controls", () => {
  it("disables fixed-palette and fixed-mode controls only for hippie, cloud and sakura", () => {
    for (const themeId of ["hippie", "cloud", "sakura"] as const) {
      const markup = renderDock(themeId);

      expect(markup).toContain("Fixed palette for this theme");
      expect(markup).not.toContain("or drag the wheel");
      expect(buttonTag(markup, 'data-landing-mode="light"')).toContain(
        "disabled",
      );
      expect(buttonTag(markup, 'data-landing-mode="dark"')).toContain(
        "disabled",
      );
      expect(tintButtons(markup)).toHaveLength(6);
      for (const button of tintButtons(markup)) {
        expect(button).toContain("disabled");
      }
      const hue = markup.match(/<input[^>]*data-landing-hue="true"[^>]*>/);

      expect(hue).not.toBeNull();
      expect(hue![0]).toContain("disabled");
      expect(markup).toContain("+ more themes");
    }

    for (const themeId of ["basic", "aquarelle"] as const) {
      const markup = renderDock(themeId);

      expect(markup).toContain("or drag the wheel");
      expect(markup).not.toContain("Fixed palette for this theme");
      expect(buttonTag(markup, 'data-landing-mode="light"')).not.toContain(
        "disabled",
      );
      expect(buttonTag(markup, 'data-landing-mode="dark"')).not.toContain(
        "disabled",
      );
      expect(tintButtons(markup)).toHaveLength(6);
      for (const button of tintButtons(markup)) {
        expect(button).not.toContain("disabled");
      }
      const hue = markup.match(/<input[^>]*data-landing-hue="true"[^>]*>/);

      expect(hue).not.toBeNull();
      expect(hue![0]).not.toContain("disabled");
      expect(markup).toContain("+ more themes");
    }
  });

  it("offers Pool instead of Stripes and keeps its modes editable", () => {
    const markup = renderDock("pool");

    expect(markup).toContain('data-landing-theme="pool"');
    expect(markup).not.toContain('data-landing-theme="stripes"');
    expect(markup).toContain("Fixed palette for this theme");
    expect(markup).not.toContain("or drag the wheel");
    expect(buttonTag(markup, 'data-landing-mode="light"')).not.toContain(
      "disabled",
    );
    expect(buttonTag(markup, 'data-landing-mode="dark"')).not.toContain(
      "disabled",
    );
    expect(tintButtons(markup)).toHaveLength(6);
    for (const button of tintButtons(markup)) {
      expect(button).toContain("disabled");
    }
    const hue = markup.match(/<input[^>]*data-landing-hue="true"[^>]*>/);

    expect(hue).not.toBeNull();
    expect(hue![0]).toContain("disabled");
  });
});
