import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import LandingTraveler from "@/features/landing/components/LandingTraveler";
import { LandingPreviewProvider } from "@/features/landing/components/LandingPreviewContext";
import { arrangeState } from "@/features/landing/helpers/arrange";
import { PAGE_WIDGET_IDS } from "@/features/landing/helpers/timeline";
import type { TravelerLook } from "@/features/landing/helpers/traveler";
import {
  INITIAL_DEMO_STATE,
  resolveDemoState,
} from "@/features/theme-playground";
import I18nProvider from "@/shared/components/I18nProvider";

function renderTraveler({
  look = "hero",
  backgroundOnly = false,
}: {
  look?: TravelerLook;
  backgroundOnly?: boolean;
} = {}): string {
  const resolved = resolveDemoState(INITIAL_DEMO_STATE);

  return renderToStaticMarkup(
    <I18nProvider locale="en">
      <LandingPreviewProvider baseUrl="https://tilink.app">
        <LandingTraveler
          arrange={arrangeState(0.3)}
          backgroundOnly={backgroundOnly}
          lifted={null}
          look={look}
          placed={PAGE_WIDGET_IDS}
          resolved={resolved}
          showSlots={look === "place"}
          themeId={INITIAL_DEMO_STATE.themeId}
        />
      </LandingPreviewProvider>
    </I18nProvider>,
  );
}

describe("LandingTraveler", () => {
  it("always renders one stable board inside the wire look", () => {
    const markup = renderTraveler({ look: "hero" });

    expect(markup).toContain('data-landing-traveler="true"');
    expect(markup).toContain('data-look="hero"');
    expect(markup.match(/data-page-board="true"/g) ?? []).toHaveLength(1);
    expect(markup).toContain("landing-board-wire");
    expect(markup).toContain('data-look="wire"');
    expect(markup).toContain("landing-compose-layer");
    expect(markup).not.toContain("landing-traveler-badge");
    expect(markup).not.toContain("data-share-phase");
    expect(markup).toContain('aria-hidden="true"');
  });

  it("switches to the themed preview without duplicating the board", () => {
    const markup = renderTraveler({ look: "themes", backgroundOnly: true });

    expect(markup.match(/data-page-board="true"/g) ?? []).toHaveLength(1);
    expect(markup).toContain('data-look="themes"');
    expect(markup).toContain('data-look="theme"');
    expect(markup).toContain('data-landing-preview="true"');
    expect(markup).toContain("landing-preview-backdrop");
    expect(markup).toContain("landing-preview-grid-hidden");
    expect(markup).not.toContain("landing-board-wire");
  });
});
