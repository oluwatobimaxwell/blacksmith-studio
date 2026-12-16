/**
 * Where a hosted checkout returns to: the billing subscription
 * surface, tagged so `useCheckoutReturn` knows what happened.
 * Personal + org paths share the shape and differ only in base, so
 * both are built from a single anchor.
 *
 * The `checkout=` tag is only meaningful for a provider that takes
 * two URLs and picks one, as Stripe does. Flutterwave takes a single
 * `redirect_url`, lands every outcome on the success path, and says
 * what happened in its own `status` param — so `readCheckoutOutcome`
 * prefers `status` and falls back to this. Do not read `checkout`
 * directly.
 *
 * This param is not written here alone. Paystack cannot report an
 * outcome on return at all, so its provider rewrites the tag to
 * `checkout=pending` server-side — see
 * `providers/paystack/pending_return.py`. Renaming the param or its values means changing
 * that file too; nothing but this note links them.
 */
export function successPathFor(subscriptionPath: string): string {
  return `${subscriptionPath}?checkout=success`
}

export function cancelPathFor(subscriptionPath: string): string {
  return `${subscriptionPath}?checkout=cancel`
}
