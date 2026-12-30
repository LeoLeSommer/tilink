import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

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
        user: { id: 1, email: "owner@example.com", name: "Owner" },
      },
      mediaBaseUrl: "",
      premium: false,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

const previewState = vi.hoisted(() => ({
  themeId: null as string | null,
  wallpaper: null as string | null,
}));

vi.mock("@/shared/hooks/useTheme", async () => {
  const { getTheme } = await import("@/themes/themeTokens");

  return {
    default: () => ({
      themeId: "basic",
      theme: getTheme("basic"),
      mode: "light",
      preferredMode: "light",
      tintId: "sage",
      tint: undefined,
      hue: undefined,
      tintHue: undefined,
      colors: {},
      wallpaper: null,
      previewThemeId: previewState.themeId,
      previewWallpaper: previewState.wallpaper,
      isPreviewing:
        previewState.themeId !== null || previewState.wallpaper !== null,
      setThemeId: vi.fn(),
      setMode: vi.fn(),
      setTint: vi.fn(),
      setTintHue: vi.fn(),
      setWallpaper: vi.fn(),
      previewTheme: vi.fn(),
      previewWallpaperFile: vi.fn(),
      clearPreview: vi.fn(),
    }),
  };
});

import PremiumPreviewToast from "@/features/home/components/PremiumPreviewToast";
import SettingsPanel from "@/features/home/components/SettingsPanel";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

const pageDocument: PageDocument = {
  profile: { name: "Taylor", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

function renderPanel(locale: "en" | "fr" = "en"): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale={locale}>
        <ThemeProvider>
          <SettingsPanel
            editing
            onClosePanel={vi.fn()}
            onOpenSettings={vi.fn()}
            onToggleEdit={vi.fn()}
            open
            toggleDisabled={false}
          />
        </ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

describe("preview notice placement", () => {
  it("renders the ribbon card inside the Theme section above the active theme card", () => {
    previewState.themeId = "hippie";
    previewState.wallpaper = null;
    const markup = renderPanel();
    const themeHeading = markup.indexOf(">Theme<");
    const banner = markup.indexOf('class="premium-preview-banner"');
    const activeCard = markup.indexOf("theme-option");

    expect(themeHeading).toBeGreaterThan(-1);
    expect(banner).toBeGreaterThan(themeHeading);
    expect(activeCard).toBeGreaterThan(banner);
  });

  it("keeps the banner out of the panel header", () => {
    previewState.themeId = "hippie";
    previewState.wallpaper = null;
    const markup = renderPanel();
    const headerEnd = markup.indexOf("Premium preview");
    expect(headerEnd).toBeGreaterThan(-1);
    expect(markup.indexOf('aria-label="Settings"')).toBeLessThan(headerEnd);
    expect(markup.indexOf(">Theme<")).toBeLessThan(headerEnd);
  });

  it("renders nothing when no preview is active", () => {
    previewState.themeId = null;
    previewState.wallpaper = null;
    const markup = renderPanel();

    expect(markup).not.toContain("premium-preview-banner");
    expect(markup).not.toContain("Premium preview");
  });

  it("renders the transient toast with label, premium CTA and labeled close button", () => {
    previewState.themeId = "hippie";
    previewState.wallpaper = null;
    const markup = renderToStaticMarkup(
      <Providers locale="fr">
        <PremiumPreviewToast />
      </Providers>,
    );

    expect(markup).toContain("premium-preview-toast");
    expect(markup).toContain("chrome-neutral");
    expect(markup).toContain("lucide-sparkles");
    expect(markup).toContain("Aperçu Premium — non enregistré");
    expect(markup).toContain('href="/premium"');
    expect(markup).toContain("Débloquer — 6 €/mois");
    expect(markup).toContain('aria-label="Quitter l&#x27;aperçu"');
    expect(markup).toContain("lucide-x");
  });

  it("renders no toast message when no preview is active", () => {
    previewState.themeId = null;
    previewState.wallpaper = null;
    const markup = renderToStaticMarkup(
      <Providers locale="en">
        <PremiumPreviewToast />
      </Providers>,
    );

    expect(markup).toBe("");
  });
});
