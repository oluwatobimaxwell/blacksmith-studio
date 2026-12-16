import type { CheckoutProvider } from '@blacksmith/api'

/** A way to pay a plan, or credits, which come with a floor. */
export type OfferedProvider = CheckoutProvider & { min_credits?: number }

export type ProviderOption = OfferedProvider & {
  /** Whether this one will take the amount already chosen. The
   *  amount is settled before the provider is, and the floors
   *  differ — so a way to pay can be on offer in general and not for
   *  this purchase. */
  isEligible: boolean
  /** The vendor's mark, shipped with this app. */
  logoUrl: string
  /** The line under its name: what it takes, or why not this. */
  note: string
}

/**
 * A payment brand's mark, by slug.
 *
 * The marks live in `public/payments/` and are named for the slug the
 * server sends, so this is a convention rather than a table: a
 * provider added on the backend renders its logo as soon as the file
 * is dropped in beside the others, with nothing here to edit. Served
 * from the app's own origin, so it resolves in every environment
 * without a second host to be reachable.
 */
export function providerLogoUrl(slug: string): string {
  return `/payments/${slug}-logo.png`
}

/**
 * The ways to pay, best one first.
 *
 * "Best" is the one that can take this amount and charges the money
 * the buyer actually holds. A Lagos card is debited in naira and a
 * dollar charge on it fails or arrives with a fee; a US card meets a
 * naira charge the same way from the other side.
 *
 * Eligibility outranks currency, because a preferred option that
 * cannot take the purchase is not a preference. Under that, the
 * reader's own currency leads and the rest follow in the order the
 * server sent them.
 *
 * Ordered by currency rather than by naming Flutterwave: this is the
 * only opinion the client holds about a provider, and it is a rule
 * rather than a list. Everything else — the vendor's name, what it
 * charges in, what it will take — arrives on the wire, so a provider
 * added on the server appears here with nothing to edit.
 *
 * The reader's currency comes from the timezone — the same guess the
 * prices use — and it is only ever an order. Every option stays on
 * screen either way, the ineligible ones included and saying why,
 * which is what makes a guess an acceptable way to decide this.
 */
export function orderProviders(
  providers: OfferedProvider[],
  readerCurrency: string,
  /** Credits being bought, held to each provider's floor; a plan has none. */
  credits?: number,
): ProviderOption[] {
  // Two criteria in order, rather than weights that would need
  // renumbering the day a third arrives.
  const prefers = (option: ProviderOption) => option.charge_currency === readerCurrency

  return providers
    .map((provider) => {
      const floor = provider.min_credits ?? 0
      const isEligible = credits === undefined || credits >= floor
      return {
        ...provider,
        isEligible,
        logoUrl: providerLogoUrl(provider.slug),
        note: isEligible ? provider.blurb : `Takes ${floor.toLocaleString()} credits or more.`,
      }
    })
    .sort((a, b) => Number(b.isEligible) - Number(a.isEligible) || Number(prefers(b)) - Number(prefers(a)))
}
