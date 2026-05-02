export const currencies = [
  { code: "INR", locale: "en-IN", symbol: "₹", name: "Indian rupee" },
  { code: "USD", locale: "en-US", symbol: "$", name: "US dollar" },
  { code: "EUR", locale: "de-DE", symbol: "€", name: "Euro" },
  { code: "GBP", locale: "en-GB", symbol: "£", name: "British pound" },
  { code: "AED", locale: "en-AE", symbol: "د.إ", name: "UAE dirham" },
  { code: "SGD", locale: "en-SG", symbol: "S$", name: "Singapore dollar" },
] as const;

export type CurrencyCode = (typeof currencies)[number]["code"];

export const defaultCurrency: CurrencyCode = "INR";

const approximateInrRates: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 83.2,
  EUR: 90.1,
  GBP: 105.6,
  AED: 22.65,
  SGD: 61.8,
};

export function convertFromInr(amount: number, currency: CurrencyCode) {
  return amount / approximateInrRates[currency];
}

export function formatMoney(amountInInr: number, currency: CurrencyCode = defaultCurrency) {
  const meta = currencies.find((c) => c.code === currency) ?? currencies[0];
  return new Intl.NumberFormat(meta.locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "INR" ? 0 : 2,
  }).format(convertFromInr(amountInInr, currency));
}
