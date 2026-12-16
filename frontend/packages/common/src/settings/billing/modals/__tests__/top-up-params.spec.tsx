/**
 * What the purchase keeps *out* of the URL.
 *
 * The amounts are form values and stay in component state. A
 * half-typed credit count is not an address; putting one in the query
 * string makes every keystroke a history entry, hands people a link
 * that reopens somebody else's half-made decision, and turns a refresh
 * into a promise the modal has to keep.
 *
 * The two things that *are* in the URL — whether the modal is open and
 * which side shows — are owned by `useCreditActions` and asserted in
 * its own spec.
 */
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { fireEvent } from '@testing-library/react'
import type { CreditConfig } from '@blacksmith/api'
import type { Audience } from '../../hooks/use-credit-actions'
import { TopUpFlow } from '../top-up-flow'

const CONFIG = {
  min_credits: 1_000,
  price_per_credit_micros: 5_000,
} as CreditConfig

/** Audience is held locally here rather than in the URL: this spec is
 *  about what the *amounts* do, and the param it would otherwise write
 *  belongs to `useCreditActions`. */
function Harness() {
  const [audience, setAudience] = useState<Audience>('personal')
  return (
    <TopUpFlow
      isOpen
      isCheckingOut={false}
      config={CONFIG}
      monthlyBudget={5_000}
      currentBalance={7_185}
      lowBalanceThreshold={2_000}
      audience={audience}
      onAudience={setAudience}
      onClose={() => {}}
      onConfirm={vi.fn()}
    />
  )
}

function renderAt() {
  const { router } = renderRoute([{ path: '/billing', element: <Harness /> }], { initialEntries: ['/billing'] })
  return { router }
}

/** The live query string, which is what a refresh would be handed. */
const search = (router: { state: { location: { search: string } } }) => router.state.location.search

describe('TopUpFlow · URL state', () => {
  it('should keep the personal amounts out of the URL', async () => {
    // Every keystroke would otherwise be a history entry.
    const { router } = renderAt()

    await userEvent.click(screen.getByRole('button', { name: /5,000 credits/i }))
    await userEvent.click(screen.getByRole('button', { name: /a different amount/i }))
    fireEvent.change(screen.getByRole('spinbutton', { name: /credits to buy/i }), { target: { value: '30000' } })

    expect(search(router)).toBe('')
  })

  it('should keep the team terms out of the URL too', async () => {
    const { router } = renderAt()

    await userEvent.click(screen.getByRole('tab', { name: /for multiple users/i }))
    await userEvent.click(screen.getByRole('button', { name: '5' }))
    await userEvent.click(screen.getByRole('button', { name: /other number of months/i }))
    fireEvent.change(screen.getByRole('spinbutton', { name: /number of months/i }), { target: { value: '4' } })

    expect(search(router)).toBe('')
  })
})
