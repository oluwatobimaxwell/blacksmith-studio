import { useMemo } from 'react'
import { readerCurrency } from '@blacksmith/common/money'
import { useCurrencies } from '@blacksmith/common/queries/billing'
import { resolveTimeZone } from '@blacksmith/common/utils'

/** This reader's currency code, by timezone; the catalog's until the
 *  currency registry loads. */
export function useReaderCurrency(enabled = true): string {
  const { data: registry } = useCurrencies(enabled)
  return useMemo(() => readerCurrency(registry, resolveTimeZone()), [registry])
}
