/**
 * Which way to pay leads.
 *
 * Two rules, in order. A provider that cannot take the amount is not
 * a preference whatever else is true of it; under that, the reader's
 * own money wins — a card is debited in one currency and meets the
 * other with a failure or a fee, from either side.
 */
import { describe, expect, it } from 'vitest'
import type { CreditProvider } from '@blacksmith/api'
import { orderProviders } from '../providers'

/** Stripe's floor is $5; Flutterwave takes a naira purchase a fifth
 *  of that, which is the reason the floors are per-provider. */
const STRIPE: CreditProvider = {
  slug: 'stripe',
  name: 'Stripe',
  blurb: 'International cards, charged in dollars.',
  charge_currency: 'USD',
  charge_currency_label: 'dollars',
  min_credits: 1_000,
}
const FLUTTERWAVE: CreditProvider = {
  slug: 'flutterwave',
  name: 'Flutterwave',
  blurb: 'Cards and bank transfer, charged in naira.',
  charge_currency: 'NGN',
  charge_currency_label: 'naira',
  min_credits: 500,
}

const BOTH = [STRIPE, FLUTTERWAVE]

const slugs = (providers: CreditProvider[], currency: 'USD' | 'NGN', credits = 5_000) =>
  orderProviders(providers, currency, credits).map((p) => p.slug)

describe('orderProviders', () => {
  it('should lead with the provider that charges the reader currency', () => {
    expect(slugs(BOTH, 'NGN')).toEqual(['flutterwave', 'stripe'])
    expect(slugs(BOTH, 'USD')).toEqual(['stripe', 'flutterwave'])
  })

  it('should sink a provider that cannot take the amount', () => {
    // 500 credits is a real naira purchase and beneath Stripe's
    // floor. Preferring Stripe for a dollar reader would select a way
    // to pay that checkout then refuses.
    expect(slugs(BOTH, 'USD', 500)).toEqual(['flutterwave', 'stripe'])
  })

  it('should mark who can take the amount and who cannot', () => {
    const [first, second] = orderProviders(BOTH, 'USD', 500)
    expect(first?.slug).toBe('flutterwave')
    expect(first?.isEligible).toBe(true)
    // Kept on the list rather than dropped: a row that vanishes
    // leaves the buyer wondering where their usual card went.
    expect(second?.slug).toBe('stripe')
    expect(second?.isEligible).toBe(false)
  })

  it('should offer every provider for a plan, which has no floor', () => {
    const options = orderProviders(BOTH, 'NGN')

    expect(options.map((p) => [p.slug, p.isEligible])).toEqual([
      ['flutterwave', true],
      ['stripe', true],
    ])
  })

  it('should say what a provider takes when it cannot take the amount', () => {
    const [, stripe] = orderProviders(BOTH, 'USD', 500)

    expect(stripe?.note).toBe('Takes 1,000 credits or more.')
  })

  it('should keep the server order among equals', () => {
    // Two dollar providers stay as they arrived — the rules rank by
    // eligibility and currency, and have nothing to say about the
    // rest.
    const paddle: CreditProvider = {
      ...STRIPE,
      slug: 'paddle',
      name: 'Paddle',
    }
    expect(slugs([STRIPE, paddle, FLUTTERWAVE], 'USD')).toEqual(['stripe', 'paddle', 'flutterwave'])
  })

  it('should resolve a mark from the slug, not a table', () => {
    // Named for whatever slug the server sends, so a provider added
    // on the backend renders its logo as soon as the file is dropped
    // in beside the others.
    const paystack: CreditProvider = {
      ...FLUTTERWAVE,
      slug: 'paystack',
      name: 'Paystack',
    }

    const [first, second] = orderProviders([FLUTTERWAVE, paystack], 'NGN', 5_000)

    expect(first?.logoUrl).toBe('/payments/flutterwave-logo.png')
    expect(second?.logoUrl).toBe('/payments/paystack-logo.png')
  })

  it('should carry the vendor copy through untouched', () => {
    // The name and the blurb are the server's. Nothing here has a
    // table of them, so a provider added on the backend arrives ready
    // to render rather than under its raw slug.
    const paystack: CreditProvider = {
      slug: 'paystack',
      name: 'Paystack',
      blurb: 'Cards and transfers, charged in naira.',
      charge_currency: 'NGN',
      charge_currency_label: 'naira',
      min_credits: 500,
    }

    const only = orderProviders([paystack], 'NGN', 5_000)[0]!

    expect(only.name).toBe('Paystack')
    expect(only.blurb).toBe('Cards and transfers, charged in naira.')
  })
})
