import { useCallback } from 'react'
import type { CreditProvider } from '@blacksmith/api'
import { CATALOG_CURRENCY, formatCatalogIn } from '@blacksmith/common/money'
import { usePriceFormat, useReaderCurrency } from '@blacksmith/common/money-display'
import { useCurrencies } from '@blacksmith/common/queries/billing'
import { chargeNote } from '../utils/currency'

interface UseDisplayCurrencyArgs {
  /** Gated, so a closed modal doesn't fetch the registry. */
  enabled?: boolean
  /** The provider that will take the money, off `CreditConfig`;
   *  undefined until it loads. */
  charge?: Pick<CreditProvider, 'charge_currency' | 'charge_currency_label'>
}

/**
 * Writing catalog amounts for this reader: in their currency (by
 * timezone, from the registry), in a provider's, and the note between
 * the two when the card is charged in another.
 *
 * **Dollars win every tie.** Before the registry loads, or for a
 * currency with no rate, amounts are written in the catalog's dollars.
 */
export function useDisplayCurrency({ enabled = true, charge }: UseDisplayCurrencyArgs = {}) {
  const { data: registry } = useCurrencies(enabled)
  const currency = useReaderCurrency(enabled)
  const format = usePriceFormat(enabled)

  // For the provider picker, where each option is priced in its own
  // money: empty rather than a dollar fallback reading "Paystack · $35".
  const formatIn = useCallback(
    (code: string | undefined, cents: number) => formatCatalogIn(cents, code, registry),
    [registry],
  )

  const note = useCallback(
    (cents: number) =>
      chargeNote(
        currency,
        charge?.charge_currency,
        registry?.catalog ?? CATALOG_CURRENCY,
        formatIn(charge?.charge_currency, cents),
        charge?.charge_currency_label ?? '',
      ),
    [charge, currency, formatIn, registry],
  )

  return { format, formatIn, note, catalog: registry?.catalog ?? CATALOG_CURRENCY }
}
