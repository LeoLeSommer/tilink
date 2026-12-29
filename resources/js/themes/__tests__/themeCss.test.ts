import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { BEACH_ACCENTS } from "@/themes/beach/palette";
import { NOCTURNE_ACCENTS } from "@/themes/nocturne/palette";
import { POOL_ACCENTS } from "@/themes/pool/palette";
import { SAKURA_ACCENTS } from "@/themes/sakura/palette";
import { contrastRatio } from "@/themes/themeColor";
import {
  resolveThemeColors,
  THEMES,
  TINTS,
  toCssVariables,
  type ThemeMode,
} from "@/themes/themeTokens";

const THEMES_DIR = join(process.cwd(), "resources", "js", "themes");
const AMBIENCE_DIR = join(THEMES_DIR, "ambience");
const APP_SOURCE = readFileSync(
  join(process.cwd(), "resources", "js", "app.tsx"),
  "utf8",
);

const BASE_CSS = readCss(join(THEMES_DIR, "base.css"));
const CHROME_CSS = readCss(join(THEMES_DIR, "chrome.css"));
const TINTS_CSS = readCss(join(THEMES_DIR, "tints.css"));
const AMBIENCE_CSS = readdirSync(AMBIENCE_DIR)
  .filter((file) => file.endsWith(".css"))
  .map((file) => readCss(join(AMBIENCE_DIR, file)))
  .join("\n");

const MODES: readonly ThemeMode[] = ["light", "dark"];

const THEME_IDS = THEMES.map((theme) => theme.id);
const TINTABLE_THEME_IDS = THEMES.filter((theme) => theme.tint !== null).map(
  (theme) => theme.id,
);
const FIXED_THEME_IDS = THEMES.filter((theme) => theme.tint === null).map(
  (theme) => theme.id,
);

const NEUTRAL_LIGHT = {
  "--background": "#ffffff",
  "--foreground": "#0b0b0c",
  "--card": "#ffffff",
  "--card-foreground": "#0b0b0c",
  "--popover": "#ffffff",
  "--popover-foreground": "#0b0b0c",
  "--primary": "#0b0b0c",
  "--primary-foreground": "#ffffff",
  "--secondary": "#f4f4f5",
  "--secondary-foreground": "#0b0b0c",
  "--muted": "#f4f4f5",
  "--muted-foreground": "#6e6e73",
  "--accent": "#f4f4f5",
  "--accent-foreground": "#0b0b0c",
  "--destructive": "#0b0b0c",
  "--border": "#e4e4e7",
  "--input": "#e4e4e7",
  "--ring": "#0b0b0c",
  "--surface": "#f4f4f5",
  "--surface-foreground": "#0b0b0c",
};

const NEUTRAL_DARK = {
  "--background": "#0b0b0c",
  "--foreground": "#fafafa",
  "--card": "#121214",
  "--card-foreground": "#fafafa",
  "--popover": "#121214",
  "--popover-foreground": "#fafafa",
  "--primary": "#fafafa",
  "--primary-foreground": "#0b0b0c",
  "--secondary": "#1c1c1f",
  "--secondary-foreground": "#fafafa",
  "--muted": "#1c1c1f",
  "--muted-foreground": "#a1a1aa",
  "--accent": "#1c1c1f",
  "--accent-foreground": "#fafafa",
  "--destructive": "#fafafa",
  "--border": "#27272a",
  "--input": "#27272a",
  "--ring": "#fafafa",
  "--surface": "#1c1c1f",
  "--surface-foreground": "#fafafa",
};

const PALETTE_TOKENS = Object.keys(
  toCssVariables(resolveThemeColors("basic", "sage", "light")),
);

const AMBIENCE_CLASS_PATTERN =
  /\b(ambience-[a-z-]+|theme-preview-(?:dots|stripes|cracks)|theme-profile-(?:dots|stripes|cracks))\b/g;

const CHROME_SELECTOR_PATTERN =
  /\b(theme-toolbar|chrome-neutral|dialog|alert-dialog|popover|sheet|tooltip)\b/i;

const ROOT_SELECTOR_PATTERN =
  /(^|[\s,>+~])(html|:root|\.dark)(?=$|[\s,>+~:.#]|\[)/;

function readCss(path: string): string {
  return readFileSync(path, "utf8");
}

function cssSelectors(css: string): string[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors: string[] = [];

  for (const match of withoutComments.matchAll(/([^{}]+)\{/g)) {
    const prelude = match[1].trim();

    if (prelude.length > 0 && !prelude.startsWith("@")) {
      selectors.push(prelude);
    }
  }

  return selectors;
}

function themeCss(themeId: string): string {
  return readCss(join(THEMES_DIR, themeId, "theme.css"));
}

function listCssFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true })
    .map((entry) => String(entry))
    .filter((entry) => entry.endsWith(".css"))
    .map((entry) => join(dir, entry));
}

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true })
    .map((entry) => String(entry))
    .filter((entry) => entry.endsWith(".ts") || entry.endsWith(".tsx"))
    .filter((entry) => !entry.includes("__tests__"))
    .map((entry) => join(dir, entry));
}

function readBlock(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);

  if (start === -1) {
    return {};
  }

  const bodyStart = css.indexOf("{", start) + 1;
  const bodyEnd = css.indexOf("}", bodyStart);
  const body = css.slice(bodyStart, bodyEnd);
  const tokens: Record<string, string> = {};

  for (const match of body.matchAll(/(--[a-z-]+):\s*([^;]+);/g)) {
    tokens[match[1]] = match[2].trim().toLowerCase();
  }

  return tokens;
}

function readBlockBody(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);

  if (start === -1) {
    return "";
  }

  const bodyStart = css.indexOf("{", start) + 1;
  const bodyEnd = css.indexOf("}", bodyStart);

  return css.slice(bodyStart, bodyEnd);
}

function expectPalette(
  css: string,
  selector: string,
  expected: Record<string, string>,
) {
  const block = readBlock(css, selector);

  expect(Object.keys(block).length).toBeGreaterThan(0);

  for (const [token, value] of Object.entries(expected)) {
    expect(block[token]).toBe(value);
  }
}

function expectBlock(
  css: string,
  selector: string,
  colors: ReturnType<typeof resolveThemeColors>,
) {
  const block = readBlock(css, selector);

  expect(Object.keys(block).length).toBeGreaterThan(0);

  for (const [token, value] of Object.entries(toCssVariables(colors))) {
    expect(block[token]).toBe(value.toLowerCase());
  }
}

function paletteDeclarations(
  css: string,
): { property: string; selector: string }[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const declarations: { property: string; selector: string }[] = [];

  for (const match of withoutComments.matchAll(/(--[a-z-]+)\s*:/g)) {
    const index = match.index ?? 0;
    const property = match[1];

    if (property !== "--theme-backdrop" && !PALETTE_TOKENS.includes(property)) {
      continue;
    }

    const open = withoutComments.lastIndexOf("{", index);
    const previousClose = withoutComments.lastIndexOf("}", open);

    if (open === -1) {
      continue;
    }

    const selector = withoutComments
      .slice(previousClose + 1, open)
      .replace(/^[\s\S]*?\}/, "")
      .trim();

    declarations.push({ property, selector });
  }

  return declarations;
}

describe("theme CSS", () => {
  it("uses the neutral palette as the base light and dark themes", () => {
    expectPalette(BASE_CSS, ":root", NEUTRAL_LIGHT);
    expectPalette(BASE_CSS, ".dark", NEUTRAL_DARK);

    const rootBody = readBlockBody(BASE_CSS, ":root");
    const darkBody = readBlockBody(BASE_CSS, ".dark");

    expect(rootBody).toContain("color-scheme: light;");
    expect(rootBody).toContain("--theme-backdrop: none;");
    expect(darkBody).toContain("color-scheme: dark;");
  });

  it("keeps the neutral chrome muted text at WCAG AA contrast", () => {
    const backgrounds = [
      "--background",
      "--card",
      "--popover",
      "--muted",
      "--surface",
    ] as const;

    for (const palette of [NEUTRAL_LIGHT, NEUTRAL_DARK]) {
      for (const background of backgrounds) {
        expect(
          contrastRatio(palette["--muted-foreground"], palette[background]),
          background,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps the chrome-neutral override on the same neutral palette", () => {
    expectPalette(CHROME_CSS, ".chrome-neutral", NEUTRAL_LIGHT);
    expectPalette(CHROME_CSS, ".dark .chrome-neutral", NEUTRAL_DARK);
  });

  it("colours the Inertia progress bar with the foreground token", () => {
    const progress = APP_SOURCE.match(/progress:\s*\{[^}]*\}/)?.[0] ?? "";

    expect(progress).toContain('color: "var(--foreground)"');
    expect(progress).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(APP_SOURCE).not.toMatch(/f53003/i);
  });

  it.each(TINTS)("matches the tint tokens for $id", (tint) => {
    for (const mode of MODES) {
      const selector =
        mode === "dark"
          ? `[data-mode="dark"][data-tint="${tint.id}"]`
          : `[data-tint="${tint.id}"]`;

      expectBlock(
        TINTS_CSS,
        selector,
        resolveThemeColors("basic", tint.id, mode),
      );
    }
  });

  it("does not use global .dark tint selectors", () => {
    expect(TINTS_CSS).not.toMatch(/\.dark\[data-tint/);
  });

  it.each(FIXED_THEME_IDS)("matches the generated tokens for %s", (themeId) => {
    expectBlock(
      themeCss(themeId),
      `[data-theme="${themeId}"]`,
      resolveThemeColors(themeId),
    );
  });

  it("matches the pool light and dark token blocks", () => {
    const css = themeCss("pool");

    for (const mode of MODES) {
      const selector =
        mode === "dark"
          ? '[data-mode="dark"][data-theme="pool"]'
          : '[data-theme="pool"]';

      expectBlock(css, selector, resolveThemeColors("pool", undefined, mode));
    }
  });

  it("matches the pool accent palette in both modes", () => {
    const css = themeCss("pool");

    for (const mode of MODES) {
      POOL_ACCENTS[mode].forEach((accent, index) => {
        const selector =
          mode === "dark"
            ? `[data-mode="dark"][data-theme="pool"] [data-accent="${index}"]`
            : `[data-theme="pool"] [data-accent="${index}"]`;

        expect(readBlock(css, selector)["--card-accent"]).toBe(
          accent.toLowerCase(),
        );
      });
    }
  });

  it("matches the beach light and dark token blocks", () => {
    const css = themeCss("beach");

    for (const mode of MODES) {
      const selector =
        mode === "dark"
          ? '[data-mode="dark"][data-theme="beach"]'
          : '[data-theme="beach"]';

      expectBlock(css, selector, resolveThemeColors("beach", undefined, mode));
    }
  });

  it("matches the beach accent palette in both modes", () => {
    const css = themeCss("beach");

    for (const mode of MODES) {
      BEACH_ACCENTS[mode].forEach((accent, index) => {
        const selector =
          mode === "dark"
            ? `[data-mode="dark"][data-theme="beach"] [data-accent="${index}"]`
            : `[data-theme="beach"] [data-accent="${index}"]`;

        expect(readBlock(css, selector)["--card-accent"]).toBe(
          accent.toLowerCase(),
        );
      });
    }
  });

  it("matches the sakura accent palette", () => {
    const css = themeCss("sakura");

    SAKURA_ACCENTS.forEach((accent, index) => {
      const selector = `[data-theme="sakura"] [data-accent="${index}"]`;

      expect(readBlock(css, selector)["--card-accent"]).toBe(
        accent.toLowerCase(),
      );
    });
  });

  it("matches the nocturne light and dark token blocks", () => {
    const css = themeCss("nocturne");

    for (const mode of MODES) {
      const selector =
        mode === "dark"
          ? '[data-mode="dark"][data-theme="nocturne"]'
          : '[data-theme="nocturne"]';

      expectBlock(
        css,
        selector,
        resolveThemeColors("nocturne", undefined, mode),
      );
    }
  });

  it("matches the nocturne accent palette in both modes", () => {
    const css = themeCss("nocturne");

    for (const mode of MODES) {
      NOCTURNE_ACCENTS[mode].forEach((accent, index) => {
        const selector =
          mode === "dark"
            ? `[data-mode="dark"][data-theme="nocturne"] [data-accent="${index}"]`
            : `[data-theme="nocturne"] [data-accent="${index}"]`;

        expect(readBlock(css, selector)["--card-accent"]).toBe(
          accent.toLowerCase(),
        );
      });
    }
  });

  it.each(THEME_IDS)("does not scope theme CSS on :root for %s", (themeId) => {
    expect(themeCss(themeId)).not.toMatch(/:root\[data-theme/);
  });

  it.each(TINTABLE_THEME_IDS)(
    "keeps palette tokens out of %s/theme.css",
    (themeId) => {
      const css = themeCss(themeId);

      for (const token of PALETTE_TOKENS) {
        expect(css).not.toContain(`${token}:`);
      }
    },
  );

  it.each(THEME_IDS)("ships a normalized theme.css for %s", (themeId) => {
    const path = join(THEMES_DIR, themeId, "theme.css");

    expect(existsSync(path)).toBe(true);
    expect(themeCss(themeId)).toContain(`[data-theme="${themeId}"]`);

    for (const otherId of THEME_IDS.filter((id) => id !== themeId)) {
      expect(themeCss(themeId)).not.toContain(`[data-theme="${otherId}"]`);
    }
  });

  it.each(THEMES)(
    "keeps the accent palette of %s in sync with its CSS",
    (theme) => {
      const indexes = new Set(
        Array.from(themeCss(theme.id).matchAll(/\[data-accent="(\d+)"\]/g)).map(
          (match) => match[1],
        ),
      );

      if (theme.accents > 1) {
        expect(indexes.size).toBe(theme.accents);
      } else {
        expect(indexes.size).toBe(0);
      }
    },
  );

  it("defines every ambience class referenced by a theme module", () => {
    const classNames = new Set<string>();

    for (const file of listSourceFiles(THEMES_DIR)) {
      const source = readFileSync(file, "utf8");

      for (const match of source.matchAll(AMBIENCE_CLASS_PATTERN)) {
        classNames.add(match[1]);
      }
    }

    expect(classNames.size).toBeGreaterThan(0);

    for (const className of classNames) {
      expect(AMBIENCE_CSS).toContain(`.${className}`);
    }
  });

  it.each(THEME_IDS)("keeps the app chrome out of %s/theme.css", (themeId) => {
    const selectors = cssSelectors(themeCss(themeId));

    expect(selectors.length).toBeGreaterThan(0);

    const chromeSelectors = selectors.filter((selector) =>
      CHROME_SELECTOR_PATTERN.test(selector),
    );

    expect(chromeSelectors).toEqual([]);
  });

  it("keeps theme and tint CSS scoped to the page-theme wrapper", () => {
    const rootTargetSelectors: { file: string; selector: string }[] = [];

    for (const file of listCssFiles(THEMES_DIR)) {
      const name = relative(THEMES_DIR, file);

      if (name === "base.css" || name === "chrome.css") {
        continue;
      }

      for (const selector of cssSelectors(readCss(file))) {
        if (ROOT_SELECTOR_PATTERN.test(selector)) {
          rootTargetSelectors.push({ file: name, selector });
        }
      }
    }

    expect(rootTargetSelectors).toEqual([]);
  });

  it("declares theme palettes and backdrops only inside wrapper scopes", () => {
    const unscoped: { file: string; property: string; selector: string }[] = [];

    for (const file of listCssFiles(THEMES_DIR)) {
      const name = relative(THEMES_DIR, file);

      if (name === "base.css" || name === "chrome.css") {
        continue;
      }

      for (const { property, selector } of paletteDeclarations(readCss(file))) {
        if (
          !selector.includes("[data-theme=") &&
          !selector.includes("[data-tint=")
        ) {
          unscoped.push({ file: name, property, selector });
        }
      }
    }

    expect(unscoped).toEqual([]);
  });
});
