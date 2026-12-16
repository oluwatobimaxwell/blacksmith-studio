/**
 * The team tab.
 *
 * Its own spec beside the personal one, matching how the two are built:
 * separate hooks, separate panels, one shared checkout. What these
 * hold above all is that the two tabs do not reach into each other —
 * the personal path is the one that already worked, and it is the one
 * a change here could quietly break.
 */
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { fireEvent } from '@testing-library/react'
import type { CreditConfig } from '@blacksmith/api'
import type { Audience } from '../../hooks/use-credit-actions'
import { TopUpFlow } from '../top-up-flow'

const CONFIG = {
  min_credits: 1_000,
  price_per_credit_micros: 5_000,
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

/** The personal tab sizes its bundles from this. The team tab does
 *  not use it — its rate is its own field, defaulting to 3,500. */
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

function renderFlow() {
  const onConfirm = vi.fn()
  render(<Harness onConfirm={onConfirm} />)
  return { onConfirm }
}

const openTeam = () => userEvent.click(screen.getByRole('tab', { name: /for multiple users/i }))

/** The estimate sentence. Its lead figure is bold, so it is a `<span>`
 *  inside the paragraph and the default text matcher — which reads a
 *  node's own text, not its descendants' — sees the two halves apart. */
const estimate = (pattern: RegExp) =>
  screen.getByText((_, el) => el?.tagName === 'P' && pattern.test(el.textContent ?? ''))

/** The free inputs sit behind a disclosure now — a row is pills until
 *  the buyer says none of them fit. `field` names both the row's
 *  "Other" pill and the input it opens. */
async function typeInto(field: RegExp, value: string) {
  await userEvent.click(screen.getByRole('button', { name: new RegExp(`other ${field.source}`, 'i') }))
  fireEvent.change(screen.getByRole('spinbutton', { name: field }), {
    target: { value },
  })
}

describe('TopUpFlow · the team tab', () => {
  it('should open on personal, not on the team', async () => {
    // The common case is one person topping up their own wallet.
    renderFlow()

    expect(await screen.findByRole('tab', { name: /personal/i })).toHaveAttribute('aria-selected', 'true')
  })

  it('should size the purchase from the roster and the runway', async () => {
    renderFlow()
    await openTeam()

    await userEvent.click(screen.getByRole('button', { name: '5' }))
    await userEvent.click(screen.getByRole('button', { name: '3 months' }))

    // 5 × 3,500 × 3 = 52,500 credits, $262.50 at half a cent each.
    expect(screen.getByRole('button', { name: /continue to checkout · \$262.50/i })).toBeInTheDocument()
  })

  it('should name every term of the sum rather than quote a total', async () => {
    // Earlier versions multiplied by a budget the buyer could not see,
    // so the total arrived as a quote they had no way to argue with.
    // The rate is behind a disclosure now; it is still on the screen.
    renderFlow()
    await openTeam()

    expect(estimate(/7,000 credits: 2 people spending 3,500 a month, for 1 month/i)).toBeInTheDocument()
  })

  it('should say the assumption out loud', async () => {
    // Everyone at their full budget is a ceiling, not a forecast.
    renderFlow()
    await openTeam()

    expect(screen.getByText(/assumes everyone spends their full allowance/i)).toBeInTheDocument()
  })

  it('should send the team amount to checkout, not the personal one', async () => {
    // The shared button reads from whichever tab is showing. Getting
    // this wrong charges the wrong amount, which is the worst bug this
    // screen can have.
    const { onConfirm } = renderFlow()
    await openTeam()

    await userEvent.click(screen.getByRole('button', { name: '3' }))
    await userEvent.click(screen.getByRole('button', { name: /continue to checkout/i }))

    // 3 × 3,500 × 1.
    expect(onConfirm).toHaveBeenCalledWith(10_500, 'stripe')
  })

  it('should leave the personal tab exactly as it was', async () => {
    // The separation the two hooks exist for: visiting the team tab
    // and coming back must not disturb a choice already made.
    const { onConfirm } = renderFlow()

    await userEvent.click(screen.getByRole('button', { name: /5,000 credits/i }))
    await openTeam()
    await userEvent.click(screen.getByRole('tab', { name: /personal/i }))

    await userEvent.click(screen.getByRole('button', { name: /continue to checkout/i }))

    expect(onConfirm).toHaveBeenCalledWith(5_000, 'stripe')
  })

  it('should take a headcount that is not on a chip', async () => {
    // A team of eleven had no way in. Rounding your own headcount to
    // something we happened to think of is not a choice.
    renderFlow()
    await openTeam()

    await typeInto(/number of people/i, '11')

    // 11 × 3,500 × 1 = 38,500.
    expect(estimate(/38,500 credits: 11 people spending 3,500 a month/i)).toBeInTheDocument()
  })

  it('should take a runway that is not on a chip', async () => {
    renderFlow()
    await openTeam()

    await typeInto(/number of months/i, '2')

    expect(estimate(/14,000 credits: 2 people spending 3,500 a month, for 2 months/i)).toBeInTheDocument()
  })

  it('should light the matching chip when a typed number is one of them', async () => {
    // One value behind both controls, so there is no mode to be in and
    // no way for the chip row and the field to disagree.
    renderFlow()
    await openTeam()

    await typeInto(/number of people/i, '5')

    expect(screen.getByRole('button', { name: '5' })).toHaveAttribute('aria-pressed', 'true')
    // And the escape hatch that opened the field stops claiming the
    // selection, so exactly one pill in the row is lit.
    expect(screen.getByRole('button', { name: /other number of people/i })).toHaveAttribute('aria-pressed', 'false')
  })

  it('should keep the per-person estimate one click away', async () => {
    // A budget is a ceiling somebody set for governance; the rate here
    // is a working figure. It is not a question most buyers can answer,
    // so it is stated in the sentence and typed only on request.
    renderFlow()
    await openTeam()

    expect(screen.queryByRole('spinbutton', { name: /credits per person/i })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /a different per-person estimate/i }))
    fireEvent.change(screen.getByRole('spinbutton', { name: /credits per person, per month/i }), {
      target: { value: '1000' },
    })

    // 2 × 1,000 × 1 = 2,000 credits, $10.
    expect(screen.getByRole('button', { name: /continue to checkout · \$10/i })).toBeInTheDocument()
  })

  it('should measure the runway in the terms the team tab asked for', async () => {
    // The summary divided every amount by one person's monthly budget,
    // so a team buying three months was told beside it that this was
    // "about eleven months of usage" — two answers to one question.
    renderFlow()
    await openTeam()

    await userEvent.click(screen.getByRole('button', { name: '5' }))
    await userEvent.click(screen.getByRole('button', { name: '3 months' }))

    expect(screen.getByText(/covers 5 people for 3 months at this rate/i)).toBeInTheDocument()
    expect(screen.queryByText(/of usage at your usual budget/i)).not.toBeInTheDocument()
  })

  it('should show the balance the active tab would move', async () => {
    renderFlow()
    await openTeam()

    // 7,185 + (2 × 3,500 × 1) = 14,185.
    expect(screen.getByText('14,185')).toBeInTheDocument()
  })

  it('should refuse a purchase under the provider minimum', async () => {
    // This used to be unreachable: the product was floored to the
    // minimum first, so a rate of 1 silently became a 1,000-credit
    // purchase and the disabled state never fired.
    renderFlow()
    await openTeam()

    await userEvent.click(screen.getByRole('button', { name: /a different per-person estimate/i }))
    fireEvent.change(screen.getByRole('spinbutton', { name: /credits per person, per month/i }), {
      target: { value: '1' },
    })

    expect(screen.getByRole('button', { name: /continue to checkout/i })).toBeDisabled()
    expect(screen.getByText(/smallest purchase is 1,000 credits/i)).toBeInTheDocument()
  })
})
