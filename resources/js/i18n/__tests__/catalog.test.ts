import en from "@/i18n/locales/en.json";
import fr from "@/i18n/locales/fr.json";

type Catalog = Record<string, unknown>;

function flatten(
  value: Catalog | unknown[],
  prefix = "",
  result: Record<string, unknown> = {},
): Record<string, unknown> {
  const entries = Array.isArray(value)
    ? value.map((entry, index) => [String(index), entry] as const)
    : Object.entries(value);

  for (const [key, entry] of entries) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (entry && typeof entry === "object") {
      flatten(entry as Catalog | unknown[], path, result);
    } else {
      result[path] = entry;
    }
  }
  return result;
}

function placeholders(value: unknown): string[] {
  if (typeof value !== "string") {
    return [];
  }
  return [...value.matchAll(/\{\{\s*(\w+)\s*\}\}/g)]
    .map((match) => match[1])
    .sort();
}

function legalText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(legalText).join("\n");
  }
  if (value && typeof value === "object") {
    return Object.values(value).map(legalText).join("\n");
  }
  return "";
}

describe("locale catalogs", () => {
  const english = flatten(en);
  const french = flatten(fr);

  it("have identical key sets", () => {
    expect(Object.keys(french).sort()).toEqual(Object.keys(english).sort());
  });

  it("use the same interpolation placeholders per key", () => {
    for (const key of Object.keys(english)) {
      expect(placeholders(french[key])).toEqual(placeholders(english[key]));
    }
  });

  it("carry the required clauses in the terms and privacy catalogs of both locales", () => {
    const terms = {
      en: legalText(en.legal.terms),
      fr: legalText(fr.legal.terms),
    };
    expect(terms.fr).toContain("293 B du CGI");
    expect(terms.fr).toContain("L. 221-18");
    expect(terms.fr).toContain("14 jours");
    expect(terms.en).toContain("293 B of the CGI");
    expect(terms.en).toContain("L. 221-18");
    expect(terms.en).toContain("14 days");

    const privacy = {
      en: legalText(en.legal.privacy),
      fr: legalText(fr.legal.privacy),
    };
    expect(privacy.fr).toContain("365 jours");
    expect(privacy.fr).toContain("CNIL");
    expect(privacy.fr).toContain("effacement");
    expect(privacy.fr).toContain("portabilité");
    expect(privacy.en).toContain("365 days");
    expect(privacy.en).toContain("CNIL");
    expect(privacy.en).toContain("erasure");
    expect(privacy.en).toContain("portability");
  });
});
