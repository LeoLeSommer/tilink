import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const context = vi.hoisted(() => ({
  saveState: "saved" as "saved" | "saving" | "error" | "conflict" | "invalid",
  saveError: null as string | null,
}));

vi.mock("@/shared/page/PageDocumentProvider", () => ({
  usePageDocument: () => ({
    saveState: context.saveState,
    saveError: context.saveError,
    retry: vi.fn(),
  }),
}));

import Providers from "@/shared/components/Providers";
import SaveIndicator from "@/shared/page/SaveIndicator";

function render(locale: "en" | "fr" = "en"): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <SaveIndicator />
    </Providers>,
  );
}

describe("SaveIndicator", () => {
  beforeEach(() => {
    context.saveState = "saved";
    context.saveError = null;
  });

  it("renders nothing once the page is saved", () => {
    expect(render()).toBe("");
  });

  it("shows the invalid document label with the first server error", () => {
    context.saveState = "invalid";
    context.saveError =
      "widgets.card-17.products.0.url: must be an http(s) URL";

    const markup = render();

    expect(markup).toContain("Save refused: invalid content");
    expect(markup).toContain(
      "widgets.card-17.products.0.url: must be an http(s) URL",
    );
    expect(markup).toContain("Retry");
    expect(markup).not.toContain("Premium");
  });

  it("localizes the invalid document label in French", () => {
    context.saveState = "invalid";

    expect(render("fr")).toContain("Enregistrement refusé : contenu invalide");
  });

  it("offers a reload action on conflicts without overwriting the server", () => {
    context.saveState = "conflict";

    const markup = render();

    expect(markup).toContain("Changed in another tab");
    expect(markup).toContain("Reload");
  });
});
