export const SHOP_MAX_PRODUCTS = 24;
export const SHOP_MAX_TITLE = 120;
export const SHOP_MAX_PRICE_CENTS = 100_000_000;

export function parsePriceToCents(value: string): number | null {
  const trimmed = value.trim().replace(/\s/g, "").replace(",", ".");

  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }

  const [euros = "0", cents = ""] = trimmed.split(".");
  const amount = Number(euros) * 100 + Number(cents.padEnd(2, "0"));

  return Number.isSafeInteger(amount) && amount <= SHOP_MAX_PRICE_CENTS
    ? amount
    : null;
}

export function formatPriceCentsToEuros(priceCents: number): string {
  const euros = Math.floor(priceCents / 100);
  const cents = priceCents % 100;

  return cents === 0
    ? String(euros)
    : `${euros},${String(cents).padStart(2, "0")}`;
}

export function formatPriceCents(priceCents: number, locale: string): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", {
    style: "currency",
    currency: "EUR",
  }).format(priceCents / 100);
}
