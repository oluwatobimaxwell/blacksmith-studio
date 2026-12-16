/**
 * The purchase list, and the receipt behind each row.
 *
 * The list is what somebody scans when they are looking for a payment.
 * Everything else a receipt is kept for was recorded and had no way to
 * reach the person who paid, which is what opening a row is for.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { CreditPurchase } from '@blacksmith/api'
import { PurchasesList } from '../purchases-list'

function purchase(over: Partial<CreditPurchase> = {}): CreditPurchase {
  return {
    id: '9f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f',
    organization_name: "Tobi's workspace",
    credits_added: 10_000,
    amount_paid_cents: 5000,
    provider: 'stripe',
    provider_label: 'Stripe',
    charge_currency_label: 'dollars',
    payment_reference: 'pi_3QxYz',
    status: 'succeeded',
    created_at: '2026-07-31T14:04:00Z',
    ...over,
  } as CreditPurchase
}

/** The list pages against the server, so a render needs the page it
 *  is on as well as the rows. */
function renderList(purchases: CreditPurchase[]) {
  return render(
    <PurchasesList purchases={purchases} total={purchases.length} page={1} pageSize={10} onPageChange={vi.fn()} />,
  )
}

describe('PurchasesList', () => {
  it('should say there are no purchases yet, the way the statement does', () => {
    renderList([])

    expect(screen.getByText('No purchases yet')).toBeInTheDocument()
    expect(screen.getByText('Credits you buy show up here, each with its receipt.')).toBeInTheDocument()
  })

  it('should open the receipt for the row that was clicked', async () => {
    const { user } = renderList([
      purchase(),
      purchase({
        id: 'b2c3d4e5-6f70-4812-9a3b-4c5d6e7f8091',
        credits_added: 5000,
        amount_paid_cents: 2500,
        payment_reference: 'pi_older',
      }),
    ])

    await user.click(screen.getByRole('button', { name: /5,000 credits/i }))

    expect(await screen.findByText('Purchase receipt')).toBeInTheDocument()
    expect(screen.getByText('pi_older')).toBeInTheDocument()
  })

  it('should say what each credit cost and who took the money', async () => {
    const { user } = renderList([purchase()])

    await user.click(screen.getByRole('button', { name: /10,000 credits/i }))

    expect(await screen.findByText('$0.005 per credit')).toBeInTheDocument()
    expect(screen.getByText("Tobi's workspace")).toBeInTheDocument()
    expect(screen.getByText('Stripe')).toBeInTheDocument()
    expect(screen.getByText('pi_3QxYz')).toBeInTheDocument()
    expect(screen.getByText('Paid')).toBeInTheDocument()
  })

  it('should own up to a card charged in another currency', async () => {
    // The amount is held in USD cents whoever took the payment, so a
    // naira purchase reads "$50" for a card debited in naira. Saying
    // so is the difference between a receipt and a wrong number.
    const { user } = renderList([
      purchase({
        provider: 'paystack',
        provider_label: 'Paystack',
        charge_currency_label: 'naira',
      }),
    ])

    await user.click(screen.getByRole('button', { name: /10,000 credits/i }))

    expect(await screen.findByText(/charged in naira at checkout/i)).toBeInTheDocument()
  })

  it('should not show a reference the payment has not been given', async () => {
    const { user } = renderList([purchase({ status: 'pending', payment_reference: '' })])

    await user.click(screen.getByRole('button', { name: /10,000 credits/i }))

    await screen.findByText('Purchase receipt')
    expect(screen.queryByText('Payment reference')).not.toBeInTheDocument()
    expect(screen.getByText(/have not heard back from the payment/i)).toBeInTheDocument()
  })
})
