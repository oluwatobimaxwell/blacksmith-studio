/**
 * Choosing who takes the money.
 *
 * Two providers charging two currencies, and a card that only accepts
 * one of them. What these hold is that the buyer is asked, that the
 * likely answer leads, and that the slug they confirmed is the slug
 * that reaches checkout — sending someone to the wrong provider is
 * the same class of bug as charging the wrong amount.
 */
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { fireEvent, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { CreditConfig } from '@blacksmith/api'
import type { Audience } from '../../hooks/use-credit-actions'
import { TopUpFlow } from '../top-up-flow'

/** Where the browser thinks it is. Hoisted so the module mock below
 *  can close over it and each test can move it. */
const zone = vi.hoisted(() => ({ current: 'UTC' }))

vi.mock('@blacksmith/common/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@blacksmith/common/utils')>()),
  resolveTimeZone: () => zone.current,
}))

/** The currency registry the server publishes: naira for Lagos. */
vi.mock('@blacksmith/common/queries/billing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@blacksmith/common/queries/billing')>()),
  useCurrencies: () => ({
    data: {
      catalog: 'USD',
      currencies: [
        { code: 'USD', symbol: '$', name: 'US dollar', label: 'dollars', decimals: 2, time_zones: [], per_usd: 1 },
        {
          code: 'NGN',
          symbol: '₦',
          name: 'Nigerian naira',
          label: 'naira',
          decimals: 2,
          time_zones: ['Africa/Lagos'],
          per_usd: 1_400,
        },
      ],
    },
  }),
}))

const BOTH = {
  // The lowest floor on offer, which is what the amount picker is
  // allowed to reach — see `lowest_credit_floor` on the server.
  min_credits: 500,
  price_per_credit_micros: 5_000,
  providers: [
    {
      slug: 'stripe',
      name: 'Stripe',
      blurb: 'International cards, charged in dollars.',
      charge_currency: 'USD',
      charge_currency_label: 'dollars',
      min_credits: 1_000,
    },
    {
      slug: 'flutterwave',
      name: 'Flutterwave',
      blurb: 'Cards and bank transfer, charged in naira.',
      charge_currency: 'NGN',
      charge_currency_label: 'naira',
      min_credits: 500,
    },
  ],
} as CreditConfig

const ONLY_STRIPE = {
  ...BOTH,
  providers: [
    {
      slug: 'stripe',
      name: 'Stripe',
      blurb: 'International cards, charged in dollars.',
      charge_currency: 'USD',
      charge_currency_label: 'dollars',
      min_credits: 1_000,
    },
  ],
} as CreditConfig

function Harness(props: Partial<React.ComponentProps<typeof TopUpFlow>>) {
  const [audience, setAudience] = useState<Audience>('personal')
  return (
    <TopUpFlow
      isOpen
      isCheckingOut={false}
      config={BOTH}
      monthlyBudget={5_000}
      currentBalance={7_185}
      lowBalanceThreshold={2_000}
      audience={audience}
      onAudience={setAudience}
      onClose={() => {}}
      onConfirm={() => {}}
      {...props}
    />
  )
}

function renderFlow(over: Partial<React.ComponentProps<typeof TopUpFlow>> = {}) {
  const onConfirm = vi.fn()
  render(<Harness onConfirm={onConfirm} {...over} />)
  return { onConfirm }
}

const startCheckout = () => userEvent.click(screen.getByRole('button', { name: /continue to checkout/i }))

/** The chooser's rows, in the order they are offered. By slug rather
 *  than by reading a name out of the copy, so this survives both a
 *  wording change and a third provider. */
const offered = () => Array.from(document.querySelectorAll('[data-slug]')).map((el) => (el as HTMLElement).dataset.slug)

describe('TopUpFlow · choosing a payment provider', () => {
  it('should ask before handing the buyer over', async () => {
    // The next thing that happens is a redirect to somebody else's
    // domain. Knowing whose is the difference between a hand-off and
    // a surprise.
    renderFlow()

    await startCheckout()

    expect(await screen.findByText(/how would you like to pay/i)).toBeInTheDocument()
  })

  it('should offer naira first to a buyer in Lagos', async () => {
    zone.current = 'Africa/Lagos'
    renderFlow()

    await startCheckout()

    expect(offered()).toEqual(['flutterwave', 'stripe'])
    expect(screen.getByRole('button', { name: /continue to flutterwave/i })).toBeInTheDocument()
  })

  it('should offer dollars first everywhere else', async () => {
    zone.current = 'Europe/London'
    renderFlow()

    await startCheckout()

    expect(offered()).toEqual(['stripe', 'flutterwave'])
    expect(screen.getByRole('button', { name: /continue to stripe/i })).toBeInTheDocument()
  })

  it('should send the provider the buyer confirmed, not the preferred one', async () => {
    // The preference is an order, not a decision. Someone in Lagos
    // paying on an international card picks the other one, and that
    // is the slug that has to reach the server.
    zone.current = 'Africa/Lagos'
    const { onConfirm } = renderFlow()

    await startCheckout()
    await userEvent.click(screen.getByRole('button', { name: /^stripe/i }))
    await userEvent.click(screen.getByRole('button', { name: /continue to stripe/i }))

    expect(onConfirm).toHaveBeenCalledWith(1_000, 'stripe')
  })

  it('should go straight to checkout when there is only one way to pay', async () => {
    // One option is not a choice, and a dialog offering it is a speed
    // bump in front of something the buyer already decided.
    zone.current = 'Africa/Lagos'
    const { onConfirm } = renderFlow({ config: ONLY_STRIPE })

    await startCheckout()

    expect(screen.queryByText(/how would you like to pay/i)).not.toBeInTheDocument()
    expect(onConfirm).toHaveBeenCalledWith(1_000, 'stripe')
  })

  it('should refuse the provider that cannot take a small purchase', async () => {
    // 500 credits is about ₦3,500: a real purchase in naira and
    // beneath Stripe's $5 floor. Offering Stripe here would send a
    // Lagos buyer to a checkout that rejects them after they picked.
    zone.current = 'Europe/London'
    const { onConfirm } = renderFlow()

    await userEvent.click(screen.getByRole('button', { name: /a different amount/i }))
    fireEvent.change(screen.getByRole('spinbutton', { name: /credits to buy/i }), {
      target: { value: '500' },
    })
    await startCheckout()

    // Eligibility outranks the reader's currency, so naira leads even
    // for a London buyer.
    expect(offered()).toEqual(['flutterwave', 'stripe'])
    expect(screen.getByText(/takes 1,000 credits or more/i)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /continue to flutterwave/i }))
    expect(onConfirm).toHaveBeenCalledWith(500, 'flutterwave')
  })

  it('should show each vendor its own mark, resolved from the slug', async () => {
    // A logo is the fastest way to recognise where you are about to
    // be sent. Named for the slug the server sends, so nothing here
    // maps a vendor to an image.
    renderFlow()

    await startCheckout()

    const marks = Array.from(document.querySelectorAll<HTMLImageElement>('[data-slug] img')).map((img) =>
      img.getAttribute('src'),
    )

    expect(marks).toEqual(['/payments/stripe-logo.png', '/payments/flutterwave-logo.png'])
  })

  it('should let the buyer back out without paying', async () => {
    renderFlow()

    await startCheckout()
    await userEvent.click(screen.getByRole('button', { name: /^back$/i }))

    // The dialog animates out, so it outlives the click by a frame.
    await waitForElementToBeRemoved(() => screen.queryByText(/how would you like to pay/i))
  })
})
