import { useCallback } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { getErrorMessage } from '@blacksmith/api'
import { useCreditCheckoutSession } from '@blacksmith/common/queries/billing'
import { useStateParams } from '@blacksmith/common/hooks'
import { useBillingConfig } from '../billing-config'
import { successPathFor, cancelPathFor } from '../utils/checkout-paths'

/**
 * Orchestrates the Buy-credits modal — open / close state plus the
 * redirect to a hosted checkout on confirm. The provider owns the
 * rest, and whichever one the buyer picked, the answer is always a
 * URL to send the browser to. Reads the subject org + return paths
 * off `BillingConfig` so the same modal ships on both the personal
 * and org surfaces.
 *
 * Open state and the chosen side live in the URL, so `?buy=true` — or
 * `?buy=true&for=team` — is a link that opens the modal where you
 * meant it. The amounts inside stay in component state: a half-typed
 * credit count is not an address.
 */
/** The modal's URL state, owned here so `close()` is the single place
 *  it is torn down — and written through `useStateParams`, which
 *  commits every key in one navigation.
 *
 *  Two separate `useStateParam` writes in the same tick do not
 *  compose: each rebuilds from the params it captured, so the second
 *  silently reinstates the key the first had just dropped, and the
 *  modal refuses to close. */
const MODAL_PARAMS = { buy: '', for: '' }

/** Which side of the modal is showing. A view preference, so it is
 *  worth a URL — a link can open straight onto the team tab. The
 *  amounts inside are form values and stay in component state. */
export type Audience = 'personal' | 'team'

export function useCreditActions() {
  const toast = useToast()
  // In the URL so the modal is addressable and the browser's back
  // button dismisses it, rather than leaving the billing page — which
  // is what people press first anyway.
  const [params, setParams] = useStateParams(MODAL_PARAMS)

  const isOpen = params.buy === 'true'
  const audience: Audience = params.for === 'team' ? 'team' : 'personal'
  const { orgId, subscriptionPath } = useBillingConfig()
  const checkout = useCreditCheckoutSession(orgId)

  const open = useCallback(() => setParams({ buy: 'true' }), [setParams])

  // Both keys torn down in one write. They were split across the hook
  // and the modal, with the modal watching its own `isOpen` prop
  // through a ref to catch the close edge — a render round trip for
  // something the one function that closes it can just do.
  const close = useCallback(() => setParams({ buy: undefined, for: undefined }), [setParams])

  const setAudience = useCallback(
    (next: Audience) => setParams({ for: next === 'team' ? 'team' : undefined }),
    [setParams],
  )

  const confirm = useCallback(
    (credits: number, provider?: string) => {
      checkout.mutate(
        {
          credits,
          // Omitted when the deployment offers one way to pay, and
          // the server falls back to its default. Sending a slug we
          // guessed would be the client deciding something it was
          // never told.
          provider,
          success_path: successPathFor(subscriptionPath),
          cancel_path: cancelPathFor(subscriptionPath),
        },
        {
          onSuccess: ({ url }) => {
            window.location.href = url
          },
          onError: (error) => {
            toast({
              title: "Couldn't start checkout",
              description: getErrorMessage(error),
              intent: 'danger',
            })
          },
        },
      )
    },
    [checkout, subscriptionPath, toast],
  )

  return {
    isOpen,
    audience,
    setAudience,
    open,
    close,
    confirm,
    isCheckingOut: checkout.isPending,
  }
}
