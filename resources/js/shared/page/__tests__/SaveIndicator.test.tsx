import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const context = vi.hoisted(() => ({
  saveState: "saved" as "saved" | "saving" | "error" | "conflict" | "invalid",
}));

vi.mock("@/shared/page/PageDocumentProvider", () => ({
  usePageDocument: () => ({
    saveState: context.saveState,
    fieldErrors: {},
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
  });

  it("keeps a polite live region announcing Saved once the page is saved", () => {
    const markup = render();

    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('role="status"');
    expect(markup).toContain(">Saved<");
    expect(markup).not.toContain("fixed bottom-4");
  });

  it("announces Saving while a save is in flight", () => {
    context.saveState = "saving";

    const markup = render();

    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("Saving…");
  });

  it("shows a localized message for invalid documents without raw paths or Retry", () => {
    context.saveState = "invalid";

    const markup = render();

    expect(markup).toContain("This change could not be saved");
    expect(markup).not.toContain("widgets.card");
    expect(markup).not.toContain("Save refused");
    expect(markup).not.toContain("Retry");
  });

  it("localizes the invalid document message in French", () => {
    context.saveState = "invalid";

    expect(render("fr")).toContain(
      "Cette modification n&#x27;a pas pu être enregistrée",
    );
  });

  it("keeps Retry for retriable network errors", () => {
    context.saveState = "error";

    const markup = render();

    expect(markup).toContain("Could not save");
    expect(markup).toContain("Retry");
  });

  it("offers a reload action on conflicts without overwriting the server", () => {
    context.saveState = "conflict";

    const markup = render();

    expect(markup).toContain("Changed in another tab");
    expect(markup).toContain("Reload");
  });
});
