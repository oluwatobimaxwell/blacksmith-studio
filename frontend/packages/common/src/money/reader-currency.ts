import type { CurrenciesResponse } from '@blacksmith/api'
import { CATALOG_CURRENCY } from './catalog-currency'
import { currencyForTimeZone } from './currency-for-time-zone'

/**
 * The currency a reader in `timeZone` is shown: one the registry lists
 * their zone under, or the catalog's. Before the registry loads, the
 * catalog's dollars, which is what every amount is held in.
 */
export function readerCurrency(registry: CurrenciesResponse | undefined, timeZone: string): string {
  if (!registry) return CATALOG_CURRENCY
  return currencyForTimeZone(timeZone, registry.currencies, registry.catalog)
}
