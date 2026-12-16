/** Places after the point, when the currency's own aren't the right
 *  ones: a cost read to the fraction of a cent. */
export interface MoneyDigits {
  min?: number
  max?: number
}

const cache = new Map<string, Intl.NumberFormat>()

/**
 * The one `Intl.NumberFormat` for a currency: its narrow symbol ("$",
 * "₦") and minor units come from the platform, so any ISO code writes
 * correctly.
 */
export function moneyFormatter(code: string, digits: MoneyDigits = {}): Intl.NumberFormat {
  const key = `${code}:${digits.min ?? ''}:${digits.max ?? ''}`
  let formatter = cache.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: digits.min,
      maximumFractionDigits: digits.max ?? digits.min,
    })
    cache.set(key, formatter)
  }
  return formatter
}
