import type { Currency } from '@blacksmith/api'

/**
 * The currency a reader in `timeZone` is shown prices in: one the
 * registry lists their zone under, or the catalog's.
 *
 * Timezone rather than locale or IP: the locale is a language
 * preference, and an IP lookup is a network call and a privacy question
 * for something the browser already knows. Only ever about display.
 */
export function currencyForTimeZone(timeZone: string, currencies: Currency[], catalog: string): string {
  return currencies.find((currency) => currency.time_zones.includes(timeZone))?.code ?? catalog
}
