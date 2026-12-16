import { keepPreviousData } from '@tanstack/react-query'
import { billingAcademyUsageHistoryRetrieveOptions, useApiQuery, type UsageHistory } from '@blacksmith/api'

export interface UsageHistoryParams {
  /** Inclusive ISO 'YYYY-MM-DD' bounds. */
  dateFrom: string
  dateTo: string
  /** How many event rows to pull for the history list (aggregates are
   *  always computed over the full range regardless). */
  limit?: number
  /** Where that window starts — the history list's page. */
  offset?: number
}

/** Org usage history for the Usage page — histogram series, by-activity
 *  and by-member breakdowns, totals, and the newest event rows, all for
 *  one date range. */
export function useUsageHistory(orgId: string | undefined, params: UsageHistoryParams) {
  return useApiQuery({
    ...billingAcademyUsageHistoryRetrieveOptions({
      path: { org_id: orgId ?? '' },
      query: {
        date_from: params.dateFrom,
        date_to: params.dateTo,
        limit: params.limit,
        offset: params.offset,
      },
    }),
    enabled: Boolean(orgId),
    // Keep the prior range on screen while the next one loads so
    // changing the filter doesn't flash the whole page to a skeleton.
    placeholderData: keepPreviousData,
  })
}

export type { UsageHistory }
