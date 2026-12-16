import { useBillingConfig, useCheckoutReturn } from '@blacksmith/common/settings/billing'
import { useCreditConfig, useCredits } from '@blacksmith/common/queries/billing'

/** What a team's billing page reads: its credits, and what a top-up costs. A checkout coming back lands here too. */
export function useBillingData() {
  useCheckoutReturn()
  const { orgId } = useBillingConfig()
  const credits = useCredits(orgId)
  const config = useCreditConfig(orgId)

  return {
    isLoading: credits.isLoading,
    isError: credits.isError,
    credits: credits.data,
    config: config.data ?? null,
  }
}
