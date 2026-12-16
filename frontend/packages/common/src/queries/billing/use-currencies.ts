import { billingCurrenciesOptions, useApiQuery } from '@blacksmith/api'

/**
 * The currency registry: every currency an amount can be shown in, its
 * rate from the catalog's dollars, and its readers' time zones. Only
 * changes on a deploy, so it is read once a session.
 */
export function useCurrencies(enabled = true) {
  return useApiQuery({
    ...billingCurrenciesOptions(),
    enabled,
    staleTime: Infinity,
  })
}
