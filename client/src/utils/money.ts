const cache = new Map<string, Intl.NumberFormat>()

function formatter(currency: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${currency}:${JSON.stringify(options)}`
  let found = cache.get(key)
  if (!found) {
    found = new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "narrowSymbol", ...options })
    cache.set(key, found)
  }
  return found
}

/** ₦1,500 or ₦1,500.50: decimals only when there are any. */
export const formatMoney = (value: number, currency: string): string => formatter(currency, { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value)
/** ₦1.2M for axes and tight tiles. */
export const compactMoney = (value: number, currency: string): string =>
  value < 10_000 ? formatMoney(Math.round(value), currency) : formatter(currency, { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(value)
/** +₦200 or -₦200 */
export const signedMoney = (value: number, currency: string): string => `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatMoney(Math.abs(value), currency)}`
export const currencySymbol = (currency: string): string =>
  formatter(currency, { maximumFractionDigits: 0 })
    .formatToParts(0)
    .find((p) => p.type === "currency")?.value ?? currency
/** +12.5% */
export const formatPercent = (value: number): string => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(Math.round(value * 10) / 10)}%`

export const CURRENCIES = ["NGN", "GHS", "KES", "ZAR", "XOF", "XAF", "UGX", "TZS", "RWF", "EGP", "MAD", "USD", "GBP", "EUR", "CAD", "AED", "INR"] as const
