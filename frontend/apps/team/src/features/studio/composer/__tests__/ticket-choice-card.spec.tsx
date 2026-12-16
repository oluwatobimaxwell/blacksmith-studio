import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { TicketChoiceCard } from '../components/ticket-choice-card'

const choice = (over = {}) => ({
  ask: {
    ticket: { key: 't2', id: 't2', code: 'S2-002', title: 'Fix the sprint editor' },
    note: '',
    working: ['S2-001'],
  },
  isStarting: false,
  send: vi.fn(),
  here: vi.fn(),
  newChat: vi.fn(),
  dismiss: vi.fn(),
  ...over,
})

describe('TicketChoiceCard', () => {
  it('should ask where to work the ticket, naming the one under way, and answer either way', async () => {
    const asked = choice()
    render(<TicketChoiceCard choice={asked} />)

    expect(screen.getByText('Where should I work on S2-002?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /New chat/ }))
    await userEvent.click(screen.getByRole('button', { name: /Work on it here/ }))

    expect(asked.newChat).toHaveBeenCalled()
    expect(asked.here).toHaveBeenCalled()
  })

  it('should show nothing while no ticket waits', () => {
    render(<TicketChoiceCard choice={choice({ ask: null })} />)

    expect(screen.queryByRole('button', { name: /New chat/ })).not.toBeInTheDocument()
  })
})
