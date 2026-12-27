import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { SessionTicketsSection } from '../components/session-tickets-section'
import { useLiveSessionTickets } from '@/api/ws-v2'
const openTicket = vi.hoisted(() => vi.fn())

vi.mock('@/api/ws-v2', () => ({ useLiveSessionTickets: vi.fn() }))
vi.mock('@/shared/ticket-link', () => ({ useTicketDrawer: () => ({ open: openTicket }) }))

const ticket = (code: string, title: string, status: string) => ({
  id: `st-${code}`,
  task_id: `t-${code}`,
  code,
  title,
  status,
  added_at: '2026-12-06T10:00:00Z',
  pr_number: null,
  pr_url: null,
  pr_branch: null,
})

describe('SessionTicketsSection', () => {
  it('should list the tickets the chat has worked, each where it stands and opening in its drawer', async () => {
    vi.mocked(useLiveSessionTickets).mockReturnValue({
      data: [
        ticket('S1-004', 'Add the logout button', 'in_review'),
        ticket('S1-007', 'Show the version', 'in_progress'),
      ],
    } as never)
    render(<SessionTicketsSection sessionId="s1" />)

    await userEvent.click(screen.getByRole('button', { name: 'S1-004 Add the logout button' }))
    expect(openTicket).toHaveBeenCalledWith('t-S1-004')
    expect(screen.getByText('In review')).toBeInTheDocument()
    expect(screen.getByText('In progress')).toBeInTheDocument()
  })

  it('should show nothing before a ticket is handed to the chat', () => {
    vi.mocked(useLiveSessionTickets).mockReturnValue({ data: [] } as never)
    render(<SessionTicketsSection sessionId="s1" />)

    expect(screen.queryByText('Tickets')).not.toBeInTheDocument()
  })
})
