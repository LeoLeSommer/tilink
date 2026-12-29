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

import { STATS_RANGES } from "@/features/home/helpers/stats";
import {
  GALLERY_FREE_IMAGES,
  GALLERY_MAX_IMAGES,
} from "@/features/home/widgets/gallery/carousel";
import { WIDGET_CATALOG } from "@/features/home/widgets/definitions";
import FaqContent from "@/features/support/components/FaqContent";
import type { FaqSection } from "@/features/support/types";
import { createI18n, type SupportedLanguage } from "@/i18n";
import en from "@/i18n/locales/en.json";
import fr from "@/i18n/locales/fr.json";
import I18nProvider from "@/shared/components/I18nProvider";
import { THEMES } from "@/themes/themeTokens";

const SUPPORT_EMAIL = "aide@example.com";

const EXAMPLE_WIDGET_TYPES = ["text", "link", "image"];

const ABSENT_FEATURE_PATTERN =
  /\b(shop|shops|shopping|boutique|boutiques|e-commerce|store|stores|merch|panier)\b/i;

function render(locale: SupportedLanguage, email = SUPPORT_EMAIL): string {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <FaqContent supportEmail={email} />
    </I18nProvider>,
  );
}

function decode(markup: string): string {
  return markup
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

function getByPath(root: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (value, key) =>
        value && typeof value === "object"
          ? (value as Record<string, unknown>)[key]
          : undefined,
      root,
    );
}

function items(catalog: typeof fr): FaqSection["items"] {
  return catalog.faq.sections.flatMap((section) => section.items);
}

function answerById(
  catalog: typeof fr,
  id: string,
  supportEmail = SUPPORT_EMAIL,
): string {
  const item = items(catalog).find((entry) => entry.id === id);
  expect(item, `FAQ item ${id}`).toBeDefined();
  return item!.answer.replaceAll("{{supportEmail}}", supportEmail);
}

describe("FaqContent", () => {
  it("has 10 to 12 translated Q/A pairs whose question keys exist in both files", () => {
    expect(fr.faq.sections.length).toBe(en.faq.sections.length);
    expect(fr.faq.sections.map((section) => section.items.length)).toEqual(
      en.faq.sections.map((section) => section.items.length),
    );

    const frenchItems = items(fr);

    expect(frenchItems.length).toBeGreaterThanOrEqual(10);
    expect(frenchItems.length).toBeLessThanOrEqual(12);

    for (let s = 0; s < fr.faq.sections.length; s += 1) {
      expect(fr.faq.sections[s].heading.trim()).not.toBe("");
      expect(en.faq.sections[s].heading.trim()).not.toBe("");

      for (let i = 0; i < fr.faq.sections[s].items.length; i += 1) {
        const path = `faq.sections.${s}.items.${i}`;
        const frQuestion = getByPath(fr, `${path}.question`);
        const enQuestion = getByPath(en, `${path}.question`);

        expect(fr.faq.sections[s].items[i].id).toBe(
          en.faq.sections[s].items[i].id,
        );
        expect(getByPath(fr, `${path}.answer`)).toBeTruthy();
        expect(getByPath(en, `${path}.answer`)).toBeTruthy();
        expect(typeof frQuestion).toBe("string");
        expect(typeof enQuestion).toBe("string");
        expect(String(frQuestion).trim()).not.toBe("");
        expect(String(enQuestion).trim()).not.toBe("");
        expect(frQuestion).not.toBe(enQuestion);
      }
    }
  });

  it("uses non-breaking spaces before French double punctuation and inside guillemets", () => {
    const strings = [
      fr.faq.title,
      fr.faq.description,
      fr.faq.intro,
      fr.faq.contactCta,
      fr.faq.privacyLink,
      ...fr.faq.sections.flatMap((section) => [
        section.heading,
        ...section.items.flatMap((item) => [item.question, item.answer]),
      ]),
    ];

    for (const value of strings) {
      for (const spaced of [" ?", " :", " ;", " !", "« ", " »"]) {
        expect(value).not.toContain(spaced);
      }
    }
  });

  it("renders plain Q/A headings and paragraphs without accordions in both locales", () => {
    for (const locale of ["fr", "en"] as const) {
      const catalog = locale === "fr" ? fr : en;
      const markup = render(locale);
      const text = decode(markup);

      expect(text).toContain('href="/"');
      expect(text).toContain('href="/contact"');
      expect(text).toContain('href="/legal/privacy"');
      expect(text).not.toContain("{{");

      expect(markup.match(/<h1\b/g) ?? []).toHaveLength(1);
      expect(markup.match(/<h2\b/g) ?? []).toHaveLength(
        catalog.faq.sections.length,
      );
      expect(markup.match(/<h3\b/g) ?? []).toHaveLength(items(catalog).length);
      expect(markup).not.toContain("<button");
      expect(markup).not.toContain("<details");
      expect(markup).not.toContain('aria-expanded="');

      for (const section of catalog.faq.sections) {
        expect(text).toContain(section.heading);
      }
      for (const item of items(catalog)) {
        expect(text).toContain(item.question);
        expect(text).toContain(
          item.answer.replaceAll("{{supportEmail}}", SUPPORT_EMAIL),
        );
      }
    }
  });

  it("gives widget examples from the registry without listing every widget", () => {
    for (const type of EXAMPLE_WIDGET_TYPES) {
      expect(
        WIDGET_CATALOG.some((definition) => definition.type === type),
      ).toBe(true);
    }

    for (const locale of ["fr", "en"] as const) {
      const catalog = locale === "fr" ? fr : en;
      const i18n = createI18n(locale);
      const catalogAnswer = answerById(catalog, "catalog");

      expect(catalogAnswer).toContain(
        i18n.t("home.widgets.common.addWidget") as string,
      );
      expect(catalogAnswer).toContain(i18n.t("home.enterEditMode") as string);
      expect(catalogAnswer).toContain(
        locale === "fr" ? "Par exemple" : "For example",
      );

      for (const type of EXAMPLE_WIDGET_TYPES) {
        const definition = WIDGET_CATALOG.find((entry) => entry.type === type)!;
        expect(catalogAnswer).toContain(
          i18n.t(definition.add.labelKey) as string,
        );
      }

      const mentionedCount = WIDGET_CATALOG.filter((definition) =>
        catalogAnswer.includes(i18n.t(definition.add.labelKey) as string),
      ).length;
      expect(mentionedCount).toBeLessThan(WIDGET_CATALOG.length);

      for (const item of items(catalog)) {
        expect(item.answer).not.toMatch(ABSENT_FEATURE_PATTERN);
        expect(item.question).not.toMatch(ABSENT_FEATURE_PATTERN);
      }
    }
  });

  it("keeps limits, prices and stats ranges aligned with code and settings", () => {
    for (const locale of ["fr", "en"] as const) {
      const catalog = locale === "fr" ? fr : en;

      const limits = answerById(catalog, "limits");
      expect(limits).toContain(String(GALLERY_FREE_IMAGES));
      expect(limits).toContain(String(GALLERY_MAX_IMAGES));

      const price = answerById(catalog, "price");
      const monthlyAmount = catalog.premium.price.monthly.match(/\d+/)?.[0];
      const annualAmount = catalog.premium.price.annual.match(/\d+/)?.[0];
      expect(monthlyAmount).toBeTruthy();
      expect(annualAmount).toBeTruthy();
      expect(price).toContain(monthlyAmount);
      expect(price).toContain(annualAmount);

      const stats = answerById(catalog, "stats");
      for (const range of STATS_RANGES) {
        expect(stats).toContain(String(range));
      }
      expect(stats).toContain(catalog.stats.title);
    }
  });

  it("explains free vs Premium themes without naming themes or counts", () => {
    for (const locale of ["fr", "en"] as const) {
      const catalog = locale === "fr" ? fr : en;
      const i18n = createI18n(locale);
      const themes = answerById(catalog, "themes");

      expect(themes).toContain(i18n.t("settings.changeTheme") as string);
      expect(themes).toContain(i18n.t("theme.premiumBadge") as string);
      expect(themes).not.toMatch(/\d/);

      for (const theme of THEMES) {
        const label = i18n.t(theme.labelKey) as string;
        const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        expect(themes).not.toMatch(new RegExp(`\\b${escaped}\\b`, "i"));
      }
    }

    expect(fr.faq.intro).not.toMatch(/musicien/i);
    expect(en.faq.intro).not.toMatch(/musician/i);
  });

  it("routes non-self-service questions and reporting to the contact email", () => {
    for (const locale of ["fr", "en"] as const) {
      const catalog = locale === "fr" ? fr : en;
      const text = decode(render(locale, "support@tilink.test"));

      for (const id of ["address", "delete", "report"]) {
        const rawItem = items(catalog).find((item) => item.id === id)!;
        expect(rawItem.answer).toContain("{{supportEmail}}");
        expect(answerById(catalog, id, "support@tilink.test")).toContain(
          "support@tilink.test",
        );
      }

      expect(text).toContain("support@tilink.test");
    }

    const placeholderText = decode(render("fr", "[SUPPORT_EMAIL]"));
    expect(placeholderText).toContain("[SUPPORT_EMAIL]");
    expect(placeholderText).not.toContain("{{");
  });
});
