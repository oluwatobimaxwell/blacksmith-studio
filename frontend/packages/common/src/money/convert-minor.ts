import type { Currency } from '@blacksmith/api'

/**
 * `minorUnits` of `from` in `to`'s minor units, at the registry's rates
 * (each currency's `per_usd`). Null when either has no rate: a figure we
 * cannot convert is left unwritten rather than guessed.
 */
export function convertMinor(minorUnits: number, from: Currency, to: Currency): number | null {
  if (from.code === to.code) return minorUnits
  if (from.per_usd === null || to.per_usd === null) return null
  const major = minorUnits / 10 ** from.decimals
  return Math.round((major / from.per_usd) * to.per_usd * 10 ** to.decimals)
}
