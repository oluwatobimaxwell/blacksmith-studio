/** What actually happened at the payment provider.
 *
 *  `pending` is the honest fourth answer: some providers return every
 *  outcome to one URL carrying nothing that distinguishes them, so
 *  the redirect says only that the buyer came back. */
export type CheckoutOutcome = 'success' | 'cancel' | 'failed' | 'pending'

/** The outcomes that may have moved money, and so want the billing
 *  queries refreshed.
 *
 *  Beside the type rather than in the hook that reads it: the hook
 *  already discriminates outcomes once to pick its wording, and
 *  deriving the same distinction a second time there is how a fifth
 *  outcome ends up refreshing nothing. */
export const SETTLING_OUTCOMES: ReadonlySet<CheckoutOutcome> = new Set(['success', 'pending'])

/** Query params the providers leave behind, cleared once read so a
 *  refresh doesn't replay the toast. */
export const CHECKOUT_PARAMS = [
  'checkout',
  'status',
  'tx_ref',
  'transaction_id',
  // Paystack's pair.
  'trxref',
  'reference',
] as const

// Flutterwave's own vocabulary. `completed` shows up in some of their
// responses where `successful` appears in others, and neither is
// documented as the canonical one — so both are treated as paid.
const PAID = new Set(['successful', 'completed'])
const ABANDONED = new Set(['cancelled', 'canceled'])

/**
 * Read the outcome out of the URL a provider returned to.
 *
 * The two providers disagree about what a return URL means, and the
 * disagreement is the whole reason this exists.
 *
 * **Stripe** takes a success URL *and* a cancel URL and picks one, so
 * which URL you land on is the answer — we bake `?checkout=success`
 * into one and `?checkout=cancel` into the other.
 *
 * **Flutterwave** takes a single `redirect_url` and sends everyone
 * there regardless, with `?status=successful|cancelled|failed` saying
 * what happened. It appends that to the URL we gave it — which is the
 * success one — so a cancelled payment arrives as
 * `?checkout=success&status=cancelled`.
 *
 * Hence: **`status` wins when present.** `checkout` only records which
 * URL we handed over, and for Flutterwave that is always the success
 * one. Reading `checkout` first would congratulate someone who just
 * backed out of paying.
 *
 * Neither param means this wasn't a return from checkout at all, and
 * the caller should stay quiet — `null`, not a guess.
 */
export function readCheckoutOutcome(params: URLSearchParams): CheckoutOutcome | null {
  const status = params.get('status')?.toLowerCase()
  if (status) {
    if (PAID.has(status)) return 'success'
    if (ABANDONED.has(status)) return 'cancel'
    // Anything else off a real provider redirect is a decline, a
    // timeout, or a word we haven't seen. None of them are payment,
    // and none of them should read as "no changes were made".
    return 'failed'
  }

  const checkout = params.get('checkout')
  if (checkout === 'success') return 'success'
  if (checkout === 'cancel') return 'cancel'
  // Tagged by a provider that cannot tell us which of the two it was
  // — see `paystack/pending_return.py`. Saying nothing would leave the
  // balance stale; saying "complete" would congratulate a decline.
  if (checkout === 'pending') return 'pending'
  return null
}
