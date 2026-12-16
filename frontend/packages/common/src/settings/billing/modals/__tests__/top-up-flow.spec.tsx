/**
 * Buying credits.
 *
 * The one flow in the app that takes money. What these hold is the
 * amount the buyer is shown and the number that reaches checkout — the
 * two things a redesign can quietly break while still looking right.
 */
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { fireEvent } from '@testing-library/react'
import type { CreditConfig } from '@blacksmith/api'
import type { Audience } from '../../hooks/use-credit-actions'
import { TopUpFlow } from '../top-up-flow'

/** 1 credit = 5,000 micro-dollars = half a cent, so 1,000 credits is
 *  $5.00 — the same shape as the seeded config. */
const CONFIG = {
  min_credits: 1_000,
  price_per_credit_micros: 5_000,
  standard_price_per_credit_micros: 5_000,
  discount_percent: 0,
  discount_plan_name: '',
  // One way to pay, so checkout goes straight out. The chooser has
  // its own spec.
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

/** A month's budget. Bundles are a fifth, a half and all of it:
 *  1,000 / 2,500 / 5,000, which is $5 / $12.50 / $25. */
const MONTHLY_BUDGET = 5_000

/** The flow is controlled: `useCreditActions` owns which side shows,
 *  so the harness plays that part. */
function Harness(props: Partial<React.ComponentProps<typeof TopUpFlow>>) {
  const [audience, setAudience] = useState<Audience>('personal')
  return (
    <TopUpFlow
      isOpen
      isCheckingOut={false}
      config={CONFIG}
      monthlyBudget={MONTHLY_BUDGET}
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

/** `userEvent.type` appends: these fields are controlled, so Chakra
 *  resets the caret on every keystroke and `{selectall}` never takes.
 *  Setting the value is what a paste does anyway. */
const typeInto = (name: RegExp, value: string) =>
  fireEvent.change(screen.getByRole('spinbutton', { name }), {
    target: { value },
  })

const openCustom = () => userEvent.click(screen.getByRole('button', { name: /a different amount/i }))

describe('TopUpFlow', () => {
  it('should show what the plan takes off, beside the price', async () => {
    renderFlow({
      config: {
        ...CONFIG,
        price_per_credit_micros: 4_750,
        standard_price_per_credit_micros: 5_000,
        discount_percent: 5,
        discount_plan_name: 'School Starter',
      },
    })

    expect(await screen.findByText('Your School Starter plan takes 5% off every top-up.')).toBeInTheDocument()
    expect(screen.getByText('5% off')).toBeInTheDocument()
    expect(screen.getByText('$5')).toHaveStyle({ textDecoration: 'line-through' })
    expect(screen.getByText(/saves you \$0.25 on these credits/)).toBeInTheDocument()
  })

  it('should say nothing of a discount the plan does not give', async () => {
    renderFlow()

    await screen.findByRole('button', { name: /continue to checkout/i })
    expect(screen.queryByText(/% off/)).not.toBeInTheDocument()
  })

  it('should open on the smallest amount', async () => {
    // A default is an anchor whatever it is, and a bigger one sells
    // more — but it also puts a number in the basket the buyer did not
    // ask for. The smallest asks for the least and leaves the other
    // two a click away.
    renderFlow()

    expect(
      await screen.findByRole('button', {
        name: /continue to checkout · \$5$/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('1,000 credits')).toBeInTheDocument()
  })

  it('should price every amount up front', async () => {
    // The old flow made you pick an amount to find out what it cost.
    renderFlow()

    expect(screen.getByText(/credits · \$5$/)).toBeInTheDocument()
    expect(screen.getByText(/credits · \$12.50/)).toBeInTheDocument()
    expect(screen.getByText(/credits · \$25/)).toBeInTheDocument()
  })

  it('should describe a month rather than promise one', async () => {
    // Nobody spends evenly, so "one month" is a promise the usage will
    // break. The amounts are described by how a month would have to go
    // for each to be right.
    renderFlow()

    expect(screen.getByText('About a week')).toBeInTheDocument()
    expect(screen.getByText('About two weeks')).toBeInTheDocument()
    expect(screen.getByText('About a month')).toBeInTheDocument()
    expect(screen.getByText(/anything you do not use stays/i)).toBeInTheDocument()
  })

  it('should switch the purchase to whichever amount is pressed', async () => {
    renderFlow()

    await userEvent.click(screen.getByRole('button', { name: /5,000 credits · \$25/i }))

    expect(screen.getByRole('button', { name: /continue to checkout · \$25/i })).toBeInTheDocument()
  })

  it('should keep the custom field out of the way until asked', async () => {
    // It answers a real need — a number arrived at somewhere else —
    // but shown up front it turns a one-click purchase into a form.
    renderFlow()

    expect(screen.queryByRole('spinbutton', { name: /credits to buy/i })).not.toBeInTheDocument()

    await openCustom()

    expect(screen.getByRole('spinbutton', { name: /credits to buy/i })).toBeInTheDocument()
  })

  it('should seed the custom field from the amount on screen', async () => {
    // Opening it must not reset the number the buyer was looking at.
    renderFlow()
    await openCustom()

    expect(screen.getByRole('spinbutton', { name: /credits to buy/i })).toHaveValue('1000')
  })

  it('should take a typed amount over the chosen one', async () => {
    renderFlow()
    await openCustom()

    typeInto(/credits to buy/i, '30000')

    expect(screen.getByRole('button', { name: /continue to checkout · \$150/i })).toBeInTheDocument()
  })

  it('should show the balance this moves, not only the price', async () => {
    // A price is what you give up. The wallet going from 7,185 to
    // 8,185 is what you get, and it is the only figure on the panel
    // the buyer can check against something they already know.
    renderFlow()

    expect(screen.getByText('7,185')).toBeInTheDocument()
    expect(screen.getByText('8,185')).toBeInTheDocument()
  })

  it('should say when the balance is under the alert the buyer set', async () => {
    // Urgency taken from their own setting is a fact they already
    // agreed to. We do not invent one.
    renderFlow({ currentBalance: 800, lowBalanceThreshold: 2_000 })

    expect(screen.getByText(/below the 2,000-credit alert you set/i)).toBeInTheDocument()
  })

  it('should stay quiet about the balance when it is healthy', async () => {
    renderFlow({ currentBalance: 40_000, lowBalanceThreshold: 2_000 })

    expect(screen.queryByText(/alert you set/i)).not.toBeInTheDocument()
  })

  it('should send the credits on screen to checkout', async () => {
    const { onConfirm } = renderFlow()

    await userEvent.click(screen.getByRole('button', { name: /continue to checkout/i }))

    expect(onConfirm).toHaveBeenCalledWith(1_000, 'stripe')
  })

  it('should refuse a purchase under the provider minimum', async () => {
    renderFlow()
    await openCustom()

    typeInto(/credits to buy/i, '500')

    expect(screen.getByRole('button', { name: /continue to checkout/i })).toBeDisabled()
    expect(screen.getByText(/smallest purchase is 1,000 credits/i)).toBeInTheDocument()
  })
})
