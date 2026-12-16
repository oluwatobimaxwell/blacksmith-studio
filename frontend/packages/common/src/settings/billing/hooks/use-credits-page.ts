import type { CreditBudget, CreditsSummary } from '@blacksmith/api'
import { useCreditBudgets } from '@blacksmith/common/queries/billing'
import { perMemberMonthlyBudget } from '../utils/estimate'
import { useCreditActions } from './use-credit-actions'

/** What a credits page reads and does: whether the balance is below its alert line, the budget a top-up is sized
 *  for, and buying more. */
export function useCreditsPage(orgId: string | undefined, credits: CreditsSummary) {
  const budgets = useCreditBudgets(orgId)
  return {
    isLow: credits.low_balance_threshold > 0 && credits.available < credits.low_balance_threshold,
    perMember: perMemberMonthlyBudget(budgets.data as CreditBudget[] | undefined),
    creditActions: useCreditActions(),
  }
}
