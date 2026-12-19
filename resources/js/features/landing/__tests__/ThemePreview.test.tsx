import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ThemePreview from "@/features/landing/components/ThemePreview";
import {
  INITIAL_DEMO_STATE,
  resolveDemoState,
} from "@/features/theme-playground";
import I18nProvider from "@/shared/components/I18nProvider";

function renderPreview({
  backgroundOnly = false,
  children,
}: {
  backgroundOnly?: boolean;
  children?: ReactNode;
} = {}): string {
  const resolved = resolveDemoState(INITIAL_DEMO_STATE);

  return renderToStaticMarkup(
    <I18nProvider locale="en">
      <ThemePreview
        backgroundOnly={backgroundOnly}
        colors={resolved.colors}
        hue={resolved.resolvedTint.hue}
        label="Live preview of a Tilink page"
        mode={resolved.resolvedMode}
        themeId={INITIAL_DEMO_STATE.themeId}
        tintId={resolved.resolvedTint.tintId}
      >
        {children}
      </ThemePreview>
    </I18nProvider>,
  );
}

describe("ThemePreview slot", () => {
  it("renders PreviewMockPage by default", () => {
    const markup = renderPreview();

    expect(markup).toContain("landing-preview-grid");
    expect(markup).toContain("Léa Le Sommer");
  });

  it("renders custom children instead of the mock page", () => {
    const markup = renderPreview({
      children: <div data-custom-slot="true">film canvas</div>,
    });

    expect(markup).toContain('data-custom-slot="true"');
    expect(markup).toContain("film canvas");
    expect(markup).not.toContain("landing-preview-grid");
  });

  it("hides the slot content when backgroundOnly is set", () => {
    const markup = renderPreview({
      backgroundOnly: true,
      children: <div data-custom-slot="true">film canvas</div>,
    });

    expect(markup).toContain("landing-preview-grid-hidden");
    expect(markup).toContain('data-custom-slot="true"');
  });
});
