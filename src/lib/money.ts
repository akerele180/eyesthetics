/** Prices are stored as integer kobo (100 kobo = ₦1). */

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 4_500_000 → "₦45,000" */
export function formatNaira(kobo: number) {
  return naira.format(kobo / 100);
}

/** 4_500_000 → "45000.00", for structured data and payment APIs. */
export function koboToDecimal(kobo: number) {
  const sign = kobo < 0 ? "-" : "";
  const abs = Math.abs(kobo);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
