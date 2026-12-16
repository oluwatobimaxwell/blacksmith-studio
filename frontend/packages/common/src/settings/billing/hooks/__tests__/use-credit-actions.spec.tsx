/**
 * Opening the buy-credits modal, from the URL.
 *
 * The last piece of the purchase to leave component state. With it in
 * the URL the whole thing is one addressable object —
 * `?buy=true&amount=2` opens straight into a configured top-up — and
 * the browser's back button dismisses the modal rather than leaving
 * the billing page, which is what people press first anyway.
 */
import { describe, expect, it } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { BillingConfigProvider } from '../../billing-config'
import { useCreditActions } from '../use-credit-actions'

/** The hook reads `BillingConfig` for the Stripe return paths. None of
 *  these reach checkout, so the values only have to exist. */
const CONFIG = {
  orgId: undefined,
  subscriptionPath: '/settings/billing',
  budgetsPath: '/settings/billing/budgets',
  plansPath: '/settings/billing/plans',
  parentCrumbs: [],
}

/** A bare probe of the open/close state — the URL is what is under
 *  test, not the modal it drives. */
function Probe() {
  const { isOpen, audience, setAudience, open, close } = useCreditActions()
  return (
    <div>
      <span data-testid="state">{isOpen ? 'open' : 'closed'}</span>
      <span data-testid="audience">{audience}</span>
      <button type="button" onClick={() => setAudience('team')}>
        Team
      </button>
      <button type="button" onClick={open}>
        Add credits
      </button>
      <button type="button" onClick={close}>
        Dismiss
      </button>
    </div>
  )
}

function renderAt(search = '') {
  return renderRoute(
    [
      {
        path: '/billing',
        element: (
          <BillingConfigProvider value={CONFIG}>
            <Probe />
          </BillingConfigProvider>
        ),
      },
    ],
    { initialEntries: [`/billing${search}`] },
  )
}

const state = () => screen.getByTestId('state').textContent
const audience = () => screen.getByTestId('audience').textContent

describe('useCreditActions · open state in the URL', () => {
  it('should start closed with nothing in the address bar', async () => {
    const { router } = renderAt()

    expect(state()).toBe('closed')
    expect(router.state.location.search).toBe('')
  })

  it('should open from the URL alone', async () => {
    // What a forwarded link has to do.
    renderAt('?buy=true')

    expect(state()).toBe('open')
  })

  it('should record opening, and leave no trace on close', async () => {
    // `useStateParam` writes a default by dropping the key, so a
    // dismissed modal returns the URL to what it was.
    const { router } = renderAt()

    await userEvent.click(screen.getByRole('button', { name: /add credits/i }))
    expect(router.state.location.search).toBe('?buy=true')

    await userEvent.click(screen.getByRole('button', { name: /dismiss/i }))
    expect(state()).toBe('closed')
    expect(router.state.location.search).toBe('')
  })

  it('should not disturb params it does not own', async () => {
    // One query string, several owners. Opening the modal must not
    // clobber whatever else the page put there.
    const { router } = renderAt('?tab=usage&range=90d')

    await userEvent.click(screen.getByRole('button', { name: /add credits/i }))

    const params = new URLSearchParams(router.state.location.search)
    expect(params.get('buy')).toBe('true')
    expect(params.get('tab')).toBe('usage')
    expect(params.get('range')).toBe('90d')
  })

  it('should record which side is showing', async () => {
    // A view preference, so it earns a URL — `?buy=true&for=team` is a
    // link that opens the modal where you meant it.
    const { router } = renderAt()

    await userEvent.click(screen.getByRole('button', { name: /^team$/i }))

    expect(audience()).toBe('team')
    expect(new URLSearchParams(router.state.location.search).get('for')).toBe('team')
  })

  it('should open on the side a link names', async () => {
    renderAt('?buy=true&for=team')

    expect(state()).toBe('open')
    expect(audience()).toBe('team')
  })

  it('should ignore a side it does not have', async () => {
    // A stale or hand-edited `?for=` would otherwise leave the switcher
    // with no segment selected.
    renderAt('?buy=true&for=nonsense')

    expect(audience()).toBe('personal')
  })

  it('should tear down both keys together on close', async () => {
    // One function owns the modal's URL state. It used to be split —
    // the hook cleared `buy`, the modal watched its own prop through a
    // ref to clear `for` — which is two writes and a render round trip
    // for something close() can just do.
    const { router } = renderAt()

    await userEvent.click(screen.getByRole('button', { name: /add credits/i }))
    await userEvent.click(screen.getByRole('button', { name: /^team$/i }))
    expect(router.state.location.search).not.toBe('')

    await userEvent.click(screen.getByRole('button', { name: /dismiss/i }))

    expect(state()).toBe('closed')
    expect(router.state.location.search).toBe('')
  })
})
