import type { CurrenciesResponse } from '@blacksmith/api'
import { convertMinor } from './convert-minor'
import { formatMoney } from './format-money'

/**
 * A catalog amount written in `code`. Empty when it can't be: the
 * registry hasn't loaded, or the currency has no rate. A converted figure
 * we cannot stand behind is worse than none.
 */
export function formatCatalogIn(
  cents: number,
  code: string | undefined,
  registry: CurrenciesResponse | undefined,
): string {
  if (!code || !registry) return ''
  const catalog = registry.currencies.find((currency) => currency.code === registry.catalog)
  const target = registry.currencies.find((currency) => currency.code === code)
  if (!catalog || !target) return ''
  const converted = convertMinor(cents, catalog, target)
  return converted === null ? '' : formatMoney(converted, code)
}
