import { useMemo } from 'react'
import { format, subDays } from 'date-fns'
import { parseApiError } from '@blacksmith/api'
import { useBillingMode, useCredits, useUsageHistory } from '@/api/hooks/billing'

export interface TeamSpend {
  mode: 'plan' | 'credit'
  /** How many days `windowCredits` covers. */
  windowDays: number
  /** Credits metered over the trailing window (token-metered LLM calls). */
  windowCredits: number
  /** What can still be spent: plan credits left plus bought ones. */
  balance: number
  threshold: number
  isLowBalance: boolean
  isLoading: boolean
  errorMessage: string | null
}

/**
 * What the wallet is doing: what the window burned, what is left,
 * and whether that is below the org's own alert line.
 *
 * Enough for the runway reading and the balance nudge, and no more.
 * The history, the per-member breakdown and the budgets live on the
 * Billing pages, which is where somebody goes to act on them.
 */
export function useTeamSpend(
  orgId: string | undefined,
  /** The window the dashboard is running on, so spend is measured
   *  over the same stretch as everything beside it. */
  windowDays = 30,
): TeamSpend {
  const dateTo = format(new Date(), 'yyyy-MM-dd')
  const dateFrom = format(subDays(new Date(), windowDays - 1), 'yyyy-MM-dd')

  const usage = useUsageHistory(orgId, { dateFrom, dateTo, limit: 1 })
  const credits = useCredits(orgId)
  const { mode } = useBillingMode(orgId)

  return useMemo<TeamSpend>(() => {
    // What can still be spent: plan credits left plus bought ones.
    const balance = credits.data?.available ?? 0
    const threshold = credits.data?.low_balance_threshold ?? 0

    return {
      mode: mode === 'plan' ? 'plan' : 'credit',
      windowDays,
      windowCredits: usage.data?.totals.credits ?? 0,
      balance,
      threshold,
      isLowBalance: threshold > 0 && balance < threshold,
      isLoading: usage.isLoading || credits.isLoading,
      errorMessage: usage.error
        ? parseApiError(usage.error).message
        : credits.error
          ? parseApiError(credits.error).message
          : null,
    }
  }, [windowDays, usage.data, usage.isLoading, usage.error, credits.data, credits.isLoading, credits.error, mode])
}
