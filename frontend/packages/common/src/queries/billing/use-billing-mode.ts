import { useSubscription } from './use-subscription'

export type BillingMode = 'plan' | 'credit' | 'usage'

interface UseBillingModeResult {
  /** `undefined` until the subscription resolves. */
  mode: BillingMode | undefined
  isLoading: boolean
  isError: boolean
}

/**
 * The deployment's billing model, read off the subscription payload
 * (`billing_mode`, set from the backend `BILLING_MODE` setting). The
 * single place the FE reads the mode — the billing route picks the
 * subscription vs. credits page from it (a self-hosted instance's
 * `usage` has neither), and the org rail labels the
 * billing entry from it, so surfaces stay mode-agnostic otherwise.
 */
export function useBillingMode(orgId: string | undefined): UseBillingModeResult {
  const subscription = useSubscription(orgId)
  const raw = subscription.data?.billing_mode
  const mode: BillingMode | undefined = subscription.data
    ? raw === 'credit' || raw === 'usage'
      ? raw
      : 'plan'
    : undefined
  return {
    mode,
    isLoading: subscription.isLoading,
    isError: subscription.isError,
  }
}
