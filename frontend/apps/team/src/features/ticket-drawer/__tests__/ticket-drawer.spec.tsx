import { describe, expect, it, vi } from 'vitest'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderRoute } from '@blacksmith/test-utils'
import { ticketDrawerActions } from '@/stores'
import { TicketDrawer } from '../components/ticket-drawer'

const tickets = vi.hoisted(() => {
  const link = (id: string, code: string) => ({ id, code, title: code, status: 'build' })
  return {
    t2: {
      task: { id: 't2', code: 'S1-007', title: 'Show the version' },
      neighbours: { previous: null, next: link('t3', 'S1-008') },
    },
    t3: {
      task: { id: 't3', code: 'S1-008', title: 'Keep the filters' },
      neighbours: { previous: link('t2', 'S1-007'), next: null },
    },
  } as Record<string, { task: { id: string; code: string; title: string }; neighbours: unknown }>
})

vi.mock('@/api/hooks/tasks', () => ({ usePrefetchTasks: () => {} }))

vi.mock('@/features/task-detail', () => ({
  useTaskView: (taskId?: string) => ({
    task: tickets[taskId ?? '']?.task,
    neighbours: tickets[taskId ?? '']?.neighbours,
  }),
  useTaskDetailsRail: () => ({ isOpen: true, toggle: () => {} }),
  TicketActions: () => null,
  TaskDetailContent: ({ chat }: { chat?: { label: string; add: () => void } }) =>
    chat ? (
      <button type="button" onClick={chat.add}>
        {chat.label}
      </button>
    ) : (
      <p>The ticket</p>
    ),
}))

const open = (address: string) =>
  renderRoute([{ path: '/w1/projects/p1/board', element: <TicketDrawer /> }], { initialEntries: [address] })

describe('TicketDrawer', () => {
  it('should open the ticket the address names, and close it off the address', async () => {
    const page = open('/w1/projects/p1/board?ticket=t2&focus=comments')

    expect(await screen.findByText('S1-007')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /close/i }))

    expect(page.router.state.location.search).toBe('')
  })

  it('should stay shut when the address names no ticket', () => {
    open('/w1/projects/p1/board')
    expect(screen.queryByText('S1-007')).not.toBeInTheDocument()
  })

  it('should step to the next ticket by its arrow, and back by ↑, in place of the one open', async () => {
    const page = open('/w1/projects/p1/board?ticket=t2')

    await userEvent.click(await screen.findByRole('button', { name: 'Next: S1-008 (↓)' }))

    expect(await screen.findByText('S1-008')).toBeInTheDocument()
    expect(page.router.state.location.search).toBe('?ticket=t3')
    expect(page.router.state.historyAction).toBe('REPLACE')

    await userEvent.keyboard('{ArrowUp}')

    expect(await screen.findByText('S1-007')).toBeInTheDocument()
    expect(page.router.state.location.search).toBe('?ticket=t2')
  })

  it('should have no arrow past the end of the board', async () => {
    open('/w1/projects/p1/board?ticket=t2')

    expect(await screen.findByRole('button', { name: 'No previous ticket' })).toBeDisabled()
  })

  it('should add the ticket to the chat under it, and close onto that chat', async () => {
    const pick = vi.fn()
    act(() => ticketDrawerActions.offer(pick))
    const page = open('/w1/projects/p1/board?ticket=t2')

    await userEvent.click(await screen.findByRole('button', { name: 'Add to chat' }))

    expect(pick).toHaveBeenCalledWith(tickets.t2?.task)
    expect(page.router.state.location.search).toBe('')
    act(() => ticketDrawerActions.withdraw(pick))
  })
})
