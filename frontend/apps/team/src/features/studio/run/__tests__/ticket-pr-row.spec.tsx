import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { SessionTicket } from '@blacksmith/api'
import { TicketPrRow } from '../components/ticket-pr-row'
import type { PrStatusState } from '../hooks/use-pr-status'

const ticket = (status: string) =>
  ({
    id: 'st-1',
    task_id: 't-1',
    code: 'S1-004',
    status,
    pr_number: 31,
    pr_url: 'https://github.com/acme/app/pull/31',
  }) as SessionTicket

const pr = (send = vi.fn()) => ({ merge: { asking: null, send } }) as unknown as PrStatusState

describe('TicketPrRow', () => {
  it("should open the ticket's pull request on GitHub and ask the teammate to merge it", async () => {
    const send = vi.fn()
    render(<TicketPrRow ticket={ticket('deploy')} pr={pr(send)} />)

    expect(screen.getByRole('link', { name: "S1-004's pull request #31 on GitHub" })).toHaveAttribute(
      'href',
      'https://github.com/acme/app/pull/31',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Merge' }))
    expect(send).toHaveBeenCalledWith('t-1')
  })

  it('should not offer to merge once the ticket is done', () => {
    render(<TicketPrRow ticket={ticket('done')} pr={pr()} />)

    expect(screen.queryByRole('button', { name: 'Merge' })).not.toBeInTheDocument()
  })
})
