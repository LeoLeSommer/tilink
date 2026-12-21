import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ThemePreview from "@/features/landing/components/ThemePreview";
import { LandingPreviewProvider } from "@/features/landing/components/LandingPreviewContext";
import {
  INITIAL_DEMO_STATE,
  resolveDemoState,
} from "@/features/theme-playground";
import I18nProvider from "@/shared/components/I18nProvider";

function renderPreview({
  backgroundOnly = false,
  children,
  look,
}: {
  backgroundOnly?: boolean;
  children?: ReactNode;
  look?: "theme" | "wire";
} = {}): string {
  const resolved = resolveDemoState(INITIAL_DEMO_STATE);

  return renderToStaticMarkup(
    <I18nProvider locale="en">
      <LandingPreviewProvider baseUrl="https://tilink.app">
        <ThemePreview
          backgroundOnly={backgroundOnly}
          colors={resolved.colors}
          hue={resolved.resolvedTint.hue}
          label="Live preview of a Tilink page"
          look={look}
          mode={resolved.resolvedMode}
          themeId={INITIAL_DEMO_STATE.themeId}
          tintId={resolved.resolvedTint.tintId}
        >
          {children}
        </ThemePreview>
      </LandingPreviewProvider>
    </I18nProvider>,
  );
}

describe("ThemePreview slot", () => {
  it("renders a PageBoard by default", () => {
    const markup = renderPreview();

    expect(markup).toContain("landing-preview");
    expect(markup).toContain('data-page-board="true"');
    expect(markup).toContain("Miku");
  });

  it("renders custom children instead of the board", () => {
    const markup = renderPreview({
      children: <div data-custom-slot="true">theme canvas</div>,
    });

    expect(markup).toContain('data-custom-slot="true"');
    expect(markup).toContain("theme canvas");
    expect(markup).not.toContain("landing-board");
  });

  it("hides the slot content when backgroundOnly is set", () => {
    const markup = renderPreview({
      backgroundOnly: true,
      children: <div data-custom-slot="true">theme canvas</div>,
    });

    expect(markup).toContain("landing-preview-grid-hidden");
    expect(markup).toContain('data-custom-slot="true"');
  });

  it("renders a wire look without theme variables or backdrop", () => {
    const markup = renderPreview({
      look: "wire",
      children: <div data-custom-slot="true">wire canvas</div>,
    });

    expect(markup).toContain('data-look="wire"');
    expect(markup).toContain('data-custom-slot="true"');
    expect(markup).not.toContain("landing-preview-backdrop");
    expect(markup).not.toContain("data-theme=");
    expect(markup).not.toContain("color-scheme");
  });
});
