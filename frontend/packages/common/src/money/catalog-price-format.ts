import type { CurrenciesResponse } from '@blacksmith/api'
import { CATALOG_CURRENCY } from './catalog-currency'
import { formatCatalogIn } from './format-catalog-in'
import { formatMoney } from './format-money'
import type { PriceFormat } from './price-format'
import { readerCurrency } from './reader-currency'

/**
 * How a reader in `timeZone` is shown catalog prices: in their currency,
 * converted at the registry's rate. **Dollars win every tie**: before the
 * registry loads, or for a currency with no rate, the catalog figure.
 */
export function catalogPriceFormat(registry: CurrenciesResponse | undefined, timeZone: string): PriceFormat {
  const currency = readerCurrency(registry, timeZone)
  return (cents) => formatCatalogIn(cents, currency, registry) || formatMoney(cents, CATALOG_CURRENCY)
}
