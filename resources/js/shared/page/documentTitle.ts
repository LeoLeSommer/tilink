const TITLE_SUFFIX = " · Tilink";
const FALLBACK_TITLE = "Tilink";

export function profileDocumentTitle(name: string): string {
  const trimmed = name.trim();

  return trimmed === "" ? FALLBACK_TITLE : `${trimmed}${TITLE_SUFFIX}`;
}
