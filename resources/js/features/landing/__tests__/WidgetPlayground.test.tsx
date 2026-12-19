import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  Link: ({
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children?: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}));

import LandingContent from "@/features/landing/components/LandingContent";
import WidgetPlayground from "@/features/landing/components/WidgetPlayground";
import { PLAYGROUND_WIDGET_TYPES } from "@/features/landing/helpers/playground";
import I18nProvider from "@/shared/components/I18nProvider";

function decode(markup: string): string {
  return markup.replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
}

function renderPlayground({
  dashboardHref = null,
  locale = "en" as const,
}: {
  dashboardHref?: string | null;
  locale?: "en" | "fr";
}): string {
  return decode(
    renderToStaticMarkup(
      <I18nProvider locale={locale}>
        <WidgetPlayground dashboardHref={dashboardHref} />
      </I18nProvider>,
    ),
  );
}

function playgroundSection(markup: string): string {
  const match = markup.match(
    /<section[^>]*data-landing-playground="true"[^>]*>[\s\S]*?<\/section>/,
  );

  expect(match).not.toBeNull();

  return match![0];
}

function widgets(markup: string): string[] {
  return Array.from(
    markup.matchAll(
      /<article[^>]*data-landing-playground-widget="[^"]+"[^>]*>/g,
    ),
    (match) => match[0],
  );
}

function addButtons(markup: string): string[] {
  return Array.from(
    markup.matchAll(
      /<button[^>]*data-landing-playground-add="([^"]+)"[^>]*>[\s\S]*?<\/button>/g,
    ),
    (match) => match[0],
  );
}

describe("landing widget playground (English)", () => {
  it("renders the pinned heading, copy, controls and the initial three widgets", () => {
    const markup = renderPlayground({ locale: "en" });
    const section = playgroundSection(markup);

    expect(section).toContain('id="landing-playground-title"');
    expect(section).toContain(">Try it yourself.<");
    expect(section).toContain(
      "Add a widget, drag it around, resize it — that's exactly how it works.",
    );
    expect(section).toContain("Add a widget");
    expect(section).toContain("Reset");
    expect(section).toContain("Nothing is saved — it's just for trying.");
    expect(section).toContain('aria-label="Widget demo grid"');

    const cards = widgets(section);

    expect(cards).toHaveLength(3);
    expect(cards.map((card) => card.match(/widget="([^"]+)"/)?.[1])).toEqual([
      "text",
      "image",
      "link",
    ]);
    expect(section).toContain('<h3 class="landing-pg-name">Text</h3>');
    expect(section).toContain('<h3 class="landing-pg-name">Image</h3>');
    expect(section).toContain('<h3 class="landing-pg-name">Link</h3>');

    expect(section).toContain('aria-label="Move Text"');
    expect(section).toContain('aria-label="Remove Text"');
    expect(section).toContain('aria-label="Resize Text"');
    expect(section.match(/aria-label="Remove /g) ?? []).toHaveLength(3);
    expect(section.match(/aria-label="Resize /g) ?? []).toHaveLength(3);
    expect(section.match(/aria-label="Move /g) ?? []).toHaveLength(3);
  });

  it("offers the five widget types in the add menu", () => {
    const section = playgroundSection(renderPlayground({ locale: "en" }));
    const buttons = addButtons(section);

    expect(buttons).toHaveLength(5);
    expect(buttons.map((button) => button.match(/add="([^"]+)"/)?.[1])).toEqual(
      [...PLAYGROUND_WIDGET_TYPES],
    );

    for (const label of ["Text", "Link", "Image", "Spotify", "Gallery"]) {
      expect(buttons.some((button) => button.includes(`>${label}<`))).toBe(
        true,
      );
    }
  });

  it("invites guests to create a page on /login", () => {
    const section = playgroundSection(renderPlayground({ locale: "en" }));

    expect(section.match(/href="\/login"/g) ?? []).toHaveLength(1);
    expect(section).toContain("Create my page");
    expect(section).not.toContain(">My page<");
  });

  it("links signed-in visitors to their dashboard page", () => {
    const section = playgroundSection(
      renderPlayground({ locale: "en", dashboardHref: "/alice" }),
    );

    expect(section).toContain('href="/alice"');
    expect(section).toContain("My page");
    expect(section).not.toContain('href="/login"');
    expect(section).not.toContain("Create my page");
  });
});

describe("landing widget playground (French)", () => {
  it("renders the pinned French copy, labels and controls", () => {
    const markup = renderPlayground({ locale: "fr" });
    const section = playgroundSection(markup);

    expect(section).toContain(">Essaie-le.<");
    expect(section).toContain(
      "Ajoute un widget, déplace-le, redimensionne-le : c'est exactement comme ça que ça marche.",
    );
    expect(section).toContain("Ajouter un widget");
    expect(section).toContain("Réinitialiser");
    expect(section).toContain(
      "Rien n'est enregistré, c'est juste pour essayer.",
    );
    expect(section).toContain(
      'aria-label="Grille de démonstration des widgets"',
    );

    expect(section).toContain('<h3 class="landing-pg-name">Texte</h3>');
    expect(section).toContain('<h3 class="landing-pg-name">Image</h3>');
    expect(section).toContain('<h3 class="landing-pg-name">Lien</h3>');
    expect(section).toContain('aria-label="Déplacer Texte"');
    expect(section).toContain('aria-label="Supprimer Texte"');
    expect(section).toContain('aria-label="Redimensionner Texte"');
    expect(section).toContain('title="Supprimer"');
    expect(section).toContain('title="Redimensionner"');

    const buttons = addButtons(section);

    expect(buttons).toHaveLength(5);

    for (const label of ["Texte", "Lien", "Image", "Spotify", "Galerie"]) {
      expect(buttons.some((button) => button.includes(`>${label}<`))).toBe(
        true,
      );
    }
  });

  it("shows the guest and signed-in CTA branches", () => {
    const guest = playgroundSection(renderPlayground({ locale: "fr" }));

    expect(guest.match(/href="\/login"/g) ?? []).toHaveLength(1);
    expect(guest).toContain("Créer ma page");

    const signedIn = playgroundSection(
      renderPlayground({ locale: "fr", dashboardHref: "/onboarding/slug" }),
    );

    expect(signedIn).toContain('href="/onboarding/slug"');
    expect(signedIn).toContain("Ma page");
    expect(signedIn).not.toContain('href="/login"');
  });
});

describe("landing section order with playground", () => {
  it("renders the playground right after the hero and before the widgets showcase", () => {
    const markup = decode(
      renderToStaticMarkup(
        <I18nProvider locale="en">
          <LandingContent dashboardHref={null} hasPage={false} showcase={[]} />
        </I18nProvider>,
      ),
    );
    const markers = [
      'class="landing-hero"',
      'data-landing-playground="true"',
      'id="widgets"',
    ];
    const positions = markers.map((marker) => markup.indexOf(marker));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});
