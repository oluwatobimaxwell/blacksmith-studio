import { moneyFormatter, type MoneyDigits } from './money-formatter'

/**
 * An amount in minor units (cents, kobo) as people read it: "$19",
 * "₦15,999.50". No ".00" on a whole amount. `code` is ISO-4217, as the
 * currency registry (`useCurrencies`) and every API field spell it.
 */
export function formatMoney(minorUnits: number, code: string): string {
  return formatMajorMoney(minorToMajor(minorUnits, code), code)
}

/** An amount in minor units as major units: 150000 kobo is 1500 naira. */
export function minorToMajor(minorUnits: number, code: string): number {
  const decimals = moneyFormatter(code).resolvedOptions().maximumFractionDigits ?? 2
  return minorUnits / 10 ** decimals
}

/**
 * An amount in major units (naira, dollars), written the same way.
 * `digits` for a figure finer than the currency's minor unit, such as a
 * per-credit price or a model call's cost.
 */
export function formatMajorMoney(amount: number, code: string, digits?: MoneyDigits): string {
  if (digits) return moneyFormatter(code, digits).format(amount)
  return moneyFormatter(code, Number.isInteger(amount) ? { min: 0, max: 0 } : {}).format(amount)
}
