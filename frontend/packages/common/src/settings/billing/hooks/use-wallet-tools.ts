import { useNavigate } from 'react-router-dom'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useCreditBudgets, useCreditPurchases } from '@blacksmith/common/queries/billing'
import { useBillingConfig } from '../billing-config'

/** What the wallet's rows report, and the ways into each: the
 *  purchases and usage drawers, the alert modal, the budgets page. */
export function useWalletTools(orgId: string | undefined) {
  const navigate = useNavigate()
  const { budgetsPath } = useBillingConfig()
  // One row each, for the counts the rows report. The rows themselves
  // are the drawers' business, fetched when opened.
  const purchases = useCreditPurchases(orgId, { pageSize: 1 })
  const budgets = useCreditBudgets(orgId)

  return {
    purchaseCount: purchases.data?.count ?? 0,
    budgetCount: (budgets.data as unknown[] | undefined)?.length ?? 0,
    history: useDisclosure(),
    usage: useDisclosure(),
    alert: useDisclosure(),
    manageBudgets: () => navigate(budgetsPath),
  }
}
