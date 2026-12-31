import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pageState = vi.hoisted(() => ({
  premium: false,
  user: { id: 1, email: "owner@example.com", name: "Owner" } as {
    id: number;
    email: string;
    name: string;
  } | null,
}));
const viewportState = vi.hoisted(() => ({ width: 1024 }));

vi.mock("@/shared/hooks/useViewportWidth", () => ({
  default: () => viewportState.width,
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: {},
    reset: vi.fn(),
    clearErrors: vi.fn(),
  }),
  usePage: () => ({
    props: {
      auth: {
        user: pageState.user,
      },
      mediaBaseUrl: "",
      pageUrl: "https://tilink.test/hello",
      premium: pageState.premium,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import SettingsPanel from "@/features/home/components/SettingsPanel";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";
import { hexToHue } from "@/themes/themeColor";
import { DEFAULT_TINTS, deriveHueTint, getTint } from "@/themes/themeTokens";

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

beforeEach(() => {
  pageState.user = { id: 1, email: "owner@example.com", name: "Owner" };
});

function render(
  locale: "en" | "fr" = "en",
  theme: PageDocument["theme"] = pageDocument.theme,
  premium = false,
  options: { width?: number; open?: boolean; editing?: boolean } = {},
): string {
  const { width = 1024, open = true, editing = true } = options;
  pageState.premium = premium;
  viewportState.width = width;
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={{ ...pageDocument, theme }}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale={locale}>
        <ThemeProvider>
          <SettingsPanel
            editing={editing}
            onClosePanel={vi.fn()}
            onOpenSettings={vi.fn()}
            onToggleEdit={vi.fn()}
            open={open}
            toggleDisabled={false}
          />
        </ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

function scrollContainer(markup: string): string {
  const start = markup.search(/<div[^>]*overflow-y-auto/);
  expect(start).toBeGreaterThan(-1);

  const tagPattern = /<\/?div\b[^>]*>/g;
  tagPattern.lastIndex = start;
  let depth = 0;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(markup)) !== null) {
    if (match[0].startsWith("</")) {
      depth -= 1;
    } else if (!match[0].endsWith("/>")) {
      depth += 1;
    }

    if (depth === 0) {
      return markup.slice(start, tagPattern.lastIndex);
    }
  }

  throw new Error("Unclosed scroll container");
}

describe("SettingsPanel", () => {
  it("shows only the active theme in the panel until the gallery opens", () => {
    const markup = render();

    expect(markup).toContain("theme-option");
    expect(markup).toContain(">Basic<");
    expect(markup).not.toContain(">Hippie<");
    expect(markup).not.toContain("Choose a theme");
  });

  it("renders the change-theme button with its localized label", () => {
    expect(render("en")).toContain('aria-label="Change theme"');
    expect(render("fr")).toContain('aria-label="Changer de thème"');
  });

  it("shows the Tilink wordmark, page address and copy-link button in the footer", () => {
    const markup = render("en");
    const footer = markup.slice(
      markup.indexOf("<footer"),
      markup.indexOf("</footer>"),
    );

    expect(footer).toContain("Tilink");
    expect(footer).toContain("https://tilink.test/hello");
    expect(footer).toContain('aria-label="Copy page link"');
    expect(footer).toContain('aria-live="polite"');

    const frenchMarkup = render("fr");
    const frenchFooter = frenchMarkup.slice(
      frenchMarkup.indexOf("<footer"),
      frenchMarkup.indexOf("</footer>"),
    );
    expect(frenchFooter).toContain("Tilink");
    expect(frenchFooter).toContain("https://tilink.test/hello");
    expect(frenchFooter).toContain('aria-label="Copier le lien de la page"');

    const scroll = scrollContainer(markup);
    expect(scroll).not.toContain("Tilink");
    expect(scroll).not.toContain("https://tilink.test/hello");
    expect(scroll).not.toContain('aria-label="Copy page link"');
  });

  it("pins the account block in a footer outside the scroll container", () => {
    const markup = render();
    const footerStart = markup.indexOf("<footer");
    const footerEnd = markup.indexOf("</footer>");
    expect(footerStart).toBeGreaterThan(-1);
    expect(footerEnd).toBeGreaterThan(footerStart);

    const footer = markup.slice(footerStart, footerEnd);
    expect(footer).toContain("owner@example.com");
    expect(footer).toContain("Sign out");

    const scroll = scrollContainer(markup);
    expect(scroll).not.toContain("owner@example.com");
    expect(scroll).not.toContain("Sign out");
    expect(scroll).toContain("theme-option");
  });

  it("links the account footer to the premium page and flags active subscriptions", () => {
    const free = render();
    const freeFooter = free.slice(
      free.indexOf("<footer"),
      free.indexOf("</footer>"),
    );
    expect(freeFooter).toContain('href="/premium"');
    expect(freeFooter).toContain("Premium");
    expect(freeFooter).not.toContain("Active");

    const premium = render("en", pageDocument.theme, true);
    const premiumFooter = premium.slice(
      premium.indexOf("<footer"),
      premium.indexOf("</footer>"),
    );
    expect(premiumFooter).toContain('href="/premium"');
    expect(premiumFooter).toContain("Premium");
    expect(premiumFooter).toContain("Active");
  });

  it("lists the legal, FAQ and contact links in the account footer in both locales", () => {
    const markup = render("en");
    const footer = markup.slice(
      markup.indexOf("<footer"),
      markup.indexOf("</footer>"),
    );

    expect(footer).toContain('aria-label="Legal information"');
    expect(footer).toContain('href="/legal/notice"');
    expect(footer).toContain("Legal notice");
    expect(footer).toContain('href="/legal/terms"');
    expect(footer).toContain(">Terms<");
    expect(footer).toContain('href="/legal/privacy"');
    expect(footer).toContain(">Privacy<");
    expect(footer).toContain('href="/faq"');
    expect(footer).toContain("Help / FAQ");
    expect(footer).toContain('href="/contact"');
    expect(footer).toContain(">Contact<");

    const frenchMarkup = render("fr");
    const frenchFooter = frenchMarkup.slice(
      frenchMarkup.indexOf("<footer"),
      frenchMarkup.indexOf("</footer>"),
    );
    expect(frenchFooter).toContain('aria-label="Informations légales"');
    expect(frenchFooter).toContain("Mentions légales");
    expect(frenchFooter).toContain("CGU/CGV");
    expect(frenchFooter).toContain("Confidentialité");
    expect(frenchFooter).toContain('href="/faq"');
    expect(frenchFooter).toContain("Aide / FAQ");
    expect(frenchFooter).toContain('href="/contact"');
    expect(frenchFooter).toContain(">Contact<");

    const scroll = scrollContainer(markup);
    expect(scroll).not.toContain('href="/legal/notice"');
    expect(scroll).not.toContain('href="/faq"');
    expect(scroll).not.toContain('href="/contact"');
  });

  it("renders the suggestion trigger as a footer row between Premium and Sign out, outside the legal nav, only when signed in", () => {
    const markup = render("en");
    const footer = markup.slice(
      markup.indexOf("<footer"),
      markup.indexOf("</footer>"),
    );

    expect(footer).toContain("Suggest an improvement");
    expect(footer).toContain("lucide-message-square-plus");
    const triggerIndex = footer.indexOf("Suggest an improvement");
    const buttonOpen = footer.lastIndexOf("<button", triggerIndex);
    expect(buttonOpen).toBeGreaterThan(-1);
    const buttonTag = footer.slice(
      buttonOpen,
      footer.indexOf(">", buttonOpen) + 1,
    );
    const button = footer.slice(
      buttonOpen,
      footer.indexOf("</button>", buttonOpen),
    );
    expect(buttonTag).toContain('type="button"');
    expect(buttonTag).toContain("rounded-lg border border-border px-3 py-2");
    expect(button).toContain("lucide-chevron-right");

    const premiumIndex = footer.indexOf('href="/premium"');
    const signOutIndex = footer.indexOf("Sign out");
    expect(premiumIndex).toBeGreaterThan(-1);
    expect(triggerIndex).toBeGreaterThan(premiumIndex);
    expect(triggerIndex).toBeLessThan(signOutIndex);

    const nav = footer.slice(footer.indexOf("<nav"), footer.indexOf("</nav>"));
    expect(nav).not.toContain("Suggest an improvement");

    const frenchFooter = render("fr");
    expect(frenchFooter).toContain("Suggérer une amélioration");

    const scroll = scrollContainer(markup);
    expect(scroll).not.toContain("Suggest an improvement");

    pageState.user = null;
    const signedOut = render("en");
    expect(signedOut).not.toContain("<footer");
    expect(signedOut).not.toContain("Suggest an improvement");
  });

  it("renders the continuous hue slider for tintable themes", () => {
    const markup = render();
    const presetHue = hexToHue(getTint(DEFAULT_TINTS.basic).light);

    expect(markup).toContain('type="range"');
    expect(markup).toContain('class="hue-slider min-w-0 flex-1"');
    expect(markup).toContain(
      `--hue-color:${deriveHueTint(presetHue, "light")}`,
    );
    expect(markup).toContain('min="0"');
    expect(markup).toContain('max="359"');
    expect(markup).toContain('step="1"');
    expect(markup).toContain('aria-label="Custom hue"');
    expect(markup).toContain(`aria-valuetext="${presetHue}°"`);
    expect(markup).toContain(`>${presetHue}°<`);
    expect(render("fr")).toContain('aria-label="Teinte personnalisée"');
  });

  it("does not render the hue slider for fixed-palette themes", () => {
    const markup = render("en", {
      themeId: "pop-punk",
      mode: "dark",
    });

    expect(markup).not.toContain('type="range"');
    expect(markup).not.toContain("Custom hue");
  });

  it("marks no preset swatch pressed while a custom hue is active", () => {
    const withPreset = render("en", {
      themeId: "basic",
      mode: "light",
      tint: "sage",
    });
    expect(withPreset).toContain('aria-label="Sage" aria-pressed="true"');

    const withHue = render("en", {
      themeId: "basic",
      mode: "light",
      tintHue: 210,
    });
    expect(withHue).toContain('aria-valuetext="210°"');
    expect(withHue).not.toMatch(
      /aria-label="(Sage|Ocean|Plum|Terracotta|Amber|Rose)"[^>]*aria-pressed="true"/,
    );
  });

  it("applies the global preset to another active theme's swatch", () => {
    const markup = render("en", {
      themeId: "dots",
      mode: "light",
      tint: "sage",
    });

    expect(markup).toContain('aria-label="Sage" aria-pressed="true"');
    expect(markup).not.toContain('aria-label="Ocean" aria-pressed="true"');
  });

  it("renders the tint heading without the active theme suffix", () => {
    const markup = render("en");

    expect(markup).toContain(">Dominant color<");
    expect(markup).not.toContain("— Basic");
  });

  it("exposes a single h1 and h2 section headings in the settings view", () => {
    const markup = render("en");

    expect(markup.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(markup).toContain(">Settings</h1>");

    const headings = (markup.match(/<h2[^>]*>[\s\S]*?<\/h2>/g) ?? []).map(
      (heading) => heading.replace(/<[^>]*>/g, "").trim(),
    );

    expect(headings).toContain("Display");
    expect(headings).toContain("Theme");
    expect(headings).toContain("Mode");
    expect(headings).toContain("Dominant color");
    expect(headings).toContain("Wallpaper");
    expect(headings.some((heading) => heading.includes("Statistics"))).toBe(
      true,
    );

    const french = render("fr");
    expect(french).toContain(">Paramètres</h1>");
    expect(french).toContain(">Couleur dominante<");
    expect(french).toContain(">Statistiques<");
  });

  it("shows the active wallpaper preview picker for free owners", () => {
    const markup = render();
    const start = markup.indexOf(">Wallpaper<");
    expect(start).toBeGreaterThan(-1);
    const wallpaperSection = markup.slice(start);

    expect(wallpaperSection).toContain("Premium");
    expect(wallpaperSection).toContain("lucide-lock");
    expect(wallpaperSection).toContain("Choose an image");
    expect(wallpaperSection).not.toContain("Remove</button>");
    expect(markup).not.toContain('type="file"');
    expect(markup).not.toContain("Available with Premium");

    const french = render("fr");
    expect(french).toContain(">Fond d&#x27;écran<");
    expect(french).toContain("Choisir une image");
    expect(french).not.toContain("Retirer</button>");
    expect(french).not.toContain("Disponible avec Premium");
  });

  it("keeps the wallpaper picker unlocked for premium owners", () => {
    const markup = render("en", pageDocument.theme, true);

    expect(markup).toContain("Choose an image");
    expect(markup).toContain("Remove");
    expect(markup).not.toContain("lucide-lock");
  });

  it("does not show the premium preview banner without an active preview", () => {
    const markup = render();

    expect(markup).not.toContain("Premium preview");
    expect(markup).not.toContain("Unlock");
  });

  it("shows the locked statistics row linking to premium for free owners", () => {
    const markup = render("en");
    const scroll = scrollContainer(markup);

    expect(scroll).toContain("Statistics");
    expect(scroll).toContain('href="/premium"');
    expect(scroll).toContain("lucide-lock");

    expect(render("fr")).toContain("Statistiques");
  });
});

describe("SettingsPanel compact editor controls", () => {
  const compactClosed = { width: 390, open: false };

  it("shows only the enter-edit FAB in compact view mode", () => {
    const markup = render("en", pageDocument.theme, false, {
      ...compactClosed,
      editing: false,
    });

    expect(markup).toContain(">Edit<");
    expect(markup).not.toContain(">Done<");
    expect(markup).not.toContain(">Settings<");
    expect(markup).not.toContain('id="settings-panel"');
    expect(markup).not.toContain("settings-panel-aside");
  });

  it("stacks the Settings and Done FABs while editing on compact in both locales", () => {
    const english = render("en", pageDocument.theme, false, {
      ...compactClosed,
      editing: true,
    });
    expect(english).toContain(">Settings<");
    expect(english).toContain(">Done<");
    expect(english).not.toContain('id="settings-panel"');

    const french = render("fr", pageDocument.theme, false, {
      ...compactClosed,
      editing: true,
    });
    expect(french).toContain(">Réglages<");
    expect(french).toContain(">Terminé<");
  });

  it("opens the settings panel full screen on compact and hides the FABs", () => {
    const markup = render("en", pageDocument.theme, false, {
      width: 390,
      open: true,
      editing: true,
    });

    expect(markup).toContain('id="settings-panel"');
    expect(markup).toContain('style="width:100%"');
    expect(markup).toContain("max-w-full");
    expect(markup).toContain("left-0");
    expect(markup).toContain('aria-label="Hide settings"');
    expect(markup).not.toContain("rounded-full px-5 shadow-lg");
    expect(markup).not.toContain(">Done<");
  });

  it("lifts compact FABs clear of the Made with Tilink badge", () => {
    const viewMarkup = render("en", pageDocument.theme, false, {
      ...compactClosed,
      editing: false,
    });
    expect(viewMarkup).toContain(
      "bottom-[calc(env(safe-area-inset-bottom)+4rem)]",
    );

    const editMarkup = render("en", pageDocument.theme, false, {
      ...compactClosed,
      editing: true,
    });
    expect(editMarkup).toContain(
      "bottom-[calc(env(safe-area-inset-bottom)+4rem)]",
    );
    expect(editMarkup).not.toContain(
      "bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]",
    );
  });

  it("keeps the desktop panel width and toggle unchanged", () => {
    const markup = render("en", pageDocument.theme, false, {
      width: 1280,
      open: true,
      editing: true,
    });

    expect(markup).toContain('style="width:360px"');
    expect(markup).not.toContain('style="width:100%"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain(">Done<");
    expect(markup).toContain(
      "bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]",
    );
    expect(markup).not.toContain(
      "bottom-[calc(env(safe-area-inset-bottom)+4rem)]",
    );
  });
});
