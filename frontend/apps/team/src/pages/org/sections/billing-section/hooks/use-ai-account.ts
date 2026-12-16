import { useBillingConfig } from '@blacksmith/common/settings/billing'
import { useAiBalance } from '@/api/hooks/billing'

/** What a self-hosted workspace's billing page reads: its accounts with AI providers, by whether the provider shares
 *  the balance. */
export function useAiAccount() {
  const { orgId } = useBillingConfig()
  const { data: accounts = [], isLoading, isError } = useAiBalance(orgId)

  return {
    isLoading,
    isError,
    isEmpty: accounts.length === 0,
    sharing: accounts.filter((account) => account.shares_balance),
    others: accounts.filter((account) => !account.shares_balance),
  }
}
