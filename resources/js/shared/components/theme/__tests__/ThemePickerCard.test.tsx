import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import Providers from "@/shared/components/Providers";
import ThemePickerCard from "@/shared/components/theme/ThemePickerCard";
import { getTheme } from "@/themes/themeTokens";

function renderCard(
  themeId: "basic" | "pop-punk",
  {
    locked = false,
    selected = false,
    locale = "en",
  }: { locked?: boolean; selected?: boolean; locale?: "en" | "fr" } = {},
): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <ThemePickerCard
        hue={undefined}
        locked={locked}
        mode="dark"
        onPress={vi.fn()}
        selected={selected}
        theme={getTheme(themeId)}
        tintId={undefined}
      />
    </Providers>,
  );
}

function buttonOpening(markup: string): string {
  return markup.match(/<button[^>]*>/)?.[0] ?? "";
}

function labelledParts(markup: string): string[] {
  const ids =
    buttonOpening(markup)
      .match(/aria-labelledby="([^"]+)"/)?.[1]
      ?.split(" ") ?? [];

  return ids.map((id) => {
    const start = markup.indexOf(`id="${id}"`);
    expect(start, id).toBeGreaterThan(-1);
    const openEnd = markup.indexOf(">", start);
    const close = markup.indexOf("</span>", openEnd);

    return markup
      .slice(openEnd + 1, close)
      .replace(/<[^>]*>/g, "")
      .trim();
  });
}

describe("ThemePickerCard", () => {
  it("names a locked premium theme with its subtitle and Premium badge", () => {
    const markup = renderCard("pop-punk", { locked: true });

    expect(buttonOpening(markup)).toContain('aria-pressed="false"');
    expect(buttonOpening(markup)).not.toContain("aria-label=");
    expect(labelledParts(markup)).toEqual([
      "Pop-punk",
      "Pink noise &amp; black tape",
      "Premium",
    ]);
    expect(markup).toContain("lucide-lock");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("<a ");
  });

  it("shows a check state on a previewed locked theme", () => {
    const markup = renderCard("pop-punk", { locked: true, selected: true });

    expect(buttonOpening(markup)).toContain('aria-pressed="true"');
    expect(labelledParts(markup)).toContain("Premium");
    expect(markup).toContain("lucide-check");
    expect(markup).toContain("lucide-lock");
    expect(markup).not.toContain('href="/premium"');
  });

  it("names a free theme with its subtitle and no Premium badge", () => {
    const markup = renderCard("basic");

    expect(buttonOpening(markup)).toContain('aria-pressed="false"');
    expect(labelledParts(markup)).toEqual(["Basic", "Clean and neutral"]);
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
    expect(markup).not.toContain("Premium");
  });

  it("localizes the locked badge and subtitle", () => {
    const markup = renderCard("pop-punk", { locked: true, locale: "fr" });

    expect(labelledParts(markup)).toEqual([
      "Pop-punk",
      "Bruit rose &amp; scotch noir",
      "Premium",
    ]);
  });
});
