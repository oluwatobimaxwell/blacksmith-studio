import {
  billingCreditCheckoutSessionCreate,
  useApiMutation,
  type CreditCheckoutSessionRequestRequest,
  type CheckoutSessionResponse,
} from '@blacksmith/api'

/**
 * Mints a hosted checkout URL for a freeform credit-pack purchase
 * against `orgId`. Same response shape as the subscription checkout —
 * the `credits` field replaces `plan_slug`.
 *
 * Which payment provider mints it is the server's business
 * (`DEFAULT_PAYMENT_PROVIDER`; Stripe or Flutterwave today), so
 * nothing here should branch on it — the answer is always a URL to
 * send the browser to.
 */
export function useCreditCheckoutSession(orgId: string | undefined) {
  return useApiMutation<
    CheckoutSessionResponse,
    Omit<CreditCheckoutSessionRequestRequest, 'subject_kind' | 'subject_id'>
  >({
    mutationFn: async (body) => {
      const { data } = await billingCreditCheckoutSessionCreate({
        body: {
          ...body,
          subject_kind: 'organization',
          subject_id: orgId ?? '',
        },
        throwOnError: true,
      })
      return data as CheckoutSessionResponse
    },
  })
}
