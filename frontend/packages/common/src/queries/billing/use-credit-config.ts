import { billingCreditConfigRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Credit-purchase config: the floor, the ways to pay, and the unit price
 * the workspace buying pays, its plan's top-up discount taken off. Used
 * by the Buy-credits modal to clamp the freeform amount input and render
 * the live "you'll pay $X" preview.
 */
export function useCreditConfig(orgId: string | undefined) {
  return useApiQuery({
    ...billingCreditConfigRetrieveOptions({ query: orgId ? { organization: orgId } : undefined }),
  })
}
