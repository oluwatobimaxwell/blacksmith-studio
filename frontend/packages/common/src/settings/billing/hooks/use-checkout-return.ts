import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useToast, type ToastOptions } from '@blacksmith/ui-kit'
import { useQueryClient } from '@tanstack/react-query'
import {
  billingAcademyCreditPurchasesListQueryKey,
  billingAcademyCreditsRetrieveQueryKey,
  billingAcademyInvoicesListQueryKey,
  billingAcademySubscriptionRetrieveQueryKey,
} from '@blacksmith/api'
import { useBillingConfig } from '../billing-config'
import {
  CHECKOUT_PARAMS,
  SETTLING_OUTCOMES,
  readCheckoutOutcome,
  type CheckoutOutcome,
} from '../utils/checkout-outcome'

/**
 * Surfaces the result of a return from a hosted checkout, whichever
 * provider ran it — see `readCheckoutOutcome` for why that isn't just
 * reading one param. Strips the provider's params so a refresh doesn't
 * replay the toast, and invalidates the org-scoped billing queries so
 * the new state lands without a second click.
 *
 * Nothing here credits anything. Money moves on the provider's
 * webhook, which may well land after this redirect does — hence "give
 * it a moment" rather than a balance the page can't promise yet.
 */
/** What each outcome is told to the buyer.
 *
 *  A table rather than a chain, so every outcome has exactly one
 *  wording and a new one cannot be added without writing it. */
const TOLD: Record<CheckoutOutcome, ToastOptions> = {
  success: {
    title: 'Checkout complete',
    description: 'Your account is updating — give it a moment.',
    intent: 'success',
  },
  // The provider sent every outcome to one URL, so claiming either
  // would be a guess — and the wrong guess in the congratulating
  // direction is the worse of the two.
  pending: {
    title: 'Confirming your payment',
    description:
      'Your account updates as soon as it clears. Nothing has changed if ' + 'the payment did not go through.',
    intent: 'info',
  },
  cancel: {
    title: 'Checkout cancelled',
    description: 'No changes were made.',
    intent: 'info',
  },
  // A decline or a timeout. Distinct from cancelling on purpose: this
  // one they tried, and telling them "no changes were made" would read
  // as their doing when it wasn't.
  failed: {
    title: "Payment didn't go through",
    description: 'Nothing was charged. You can try again.',
    intent: 'danger',
  },
}

export function useCheckoutReturn() {
  const { orgId } = useBillingConfig()
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const consumed = useRef(false)

  useEffect(() => {
    const result = readCheckoutOutcome(params)
    if (!result || consumed.current) return
    consumed.current = true

    toast(TOLD[result])

    // Whatever may have moved money refreshes the billing queries, so
    // a webhook that lands before the redirect shows immediately.
    if (orgId && SETTLING_OUTCOMES.has(result)) {
      const path = { path: { org_id: orgId } }
      const keys = [
        billingAcademySubscriptionRetrieveQueryKey,
        billingAcademyCreditsRetrieveQueryKey,
        billingAcademyCreditPurchasesListQueryKey,
        billingAcademyInvoicesListQueryKey,
      ]
      keys.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey: queryKey(path) })
      })
    }

    const next = new URLSearchParams(params)
    CHECKOUT_PARAMS.forEach((param) => next.delete(param))
    setParams(next, { replace: true })
  }, [orgId, params, setParams, toast, queryClient])
}
