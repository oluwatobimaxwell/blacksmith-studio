import { useMemo } from 'react'
import { catalogPriceFormat, type PriceFormat } from '@blacksmith/common/money'
import { useCurrencies } from '@blacksmith/common/queries/billing'
import { resolveTimeZone } from '@blacksmith/common/utils'

/** Catalog prices for this reader, in the currency of their timezone.
 *  Dollars until the currency registry loads. */
export function usePriceFormat(enabled = true): PriceFormat {
  const { data: registry } = useCurrencies(enabled)
  return useMemo(() => catalogPriceFormat(registry, resolveTimeZone()), [registry])
}
