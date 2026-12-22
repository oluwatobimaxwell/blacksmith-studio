import { sessionTarget } from '@/api/hooks/chat'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderRoute } from '@blacksmith/test-utils'
import { TicketsView } from '../components/tickets-view'

const ticket = {
  id: 't2',
  sprint: 'sp1',
  code: 'S1-007',
  title: 'Show the version',
  status: 'todo',
  domain: 'generic',
  updated_at: '2026-12-01T10:00:00Z',
}
const counts = {
  total: 1,
  draft: 0,
  todo: 1,
  in_progress: 0,
  in_review: 0,
  walkthrough: 0,
  qa: 0,
  design_review: 0,
  backlog: 0,
  plan: 0,
  design: 0,
  build: 0,
  test: 0,
  deploy: 0,
  maintain: 0,
  blocked: 0,
  completed: 0,
  cancelled: 0,
}
const running = {
  id: 'sp1',
  number: 2,
  name: 'Editor fixes',
  status: 'active',
  is_backlog: false,
  start_date: '2026-12-01',
  end_date: '2026-12-14',
  task_counts: counts,
}

vi.mock('@/shared/hooks', async (original) => ({
  ...(await original<typeof import('@/shared/hooks')>()),
  useCurrentProject: () => ({ workspaceId: 'w1', projectId: 'p1' }),
}))
vi.mock('@/api/ws-v2', () => ({
  useLiveSprintsList: ({ status }: { status: string }) => ({
    isLoading: false,
    data: { results: status === 'active' ? [running] : [] },
  }),
  useLiveSessionTickets: () => ({
    data: [{ id: 'st1', task_id: 't2', code: 'S1-007', title: 'Show the version', status: 'todo', added_at: '' }],
  }),
}))
vi.mock('@/api/hooks/sprint-studio', () => ({
  useSprintDrafts: () => ({ data: { results: [] } }),
  useOpenSprintDraft: () => ({ mutate: vi.fn(), isPending: false }),
}))
// The app's own pages, as they open in the tab; their own specs cover what they show.
vi.mock('@/pages/sprints', async (original) => ({
  ...(await original<typeof import('@/pages/sprints')>()),
  SprintsOverview: () => <p>Every sprint</p>,
}))
vi.mock('@/pages/sprint', () => ({
  SprintDetail: ({ sprintId }: { sprintId: string }) => <p>Sprint page {sprintId}</p>,
}))
vi.mock('@/pages/backlog', () => ({ BacklogBoard: () => <p>The backlog board</p>, useBacklogPage: () => ({}) }))
vi.mock('@/features/task-detail', () => ({
  useTaskView: () => ({ task: ticket }),
  useTaskDetailsRail: () => ({ isOpen: true, toggle: () => {} }),
  TicketActions: () => null,
  TaskDetailContent: ({ chat }: { chat?: { label: string; add: () => void } }) => (
    <button type="button" onClick={chat?.add}>
      {chat?.label}
    </button>
  ),
}))

function renderTab(sessionId: string, onPick = vi.fn()) {
  return renderRoute(
    [
      {
        path: '/:workspaceId/projects/:projectId/chat',
        element: <TicketsView projectId="p1" target={sessionTarget('p1', sessionId)} onPick={onPick} />,
      },
    ],
    { initialEntries: ['/w1/projects/p1/chat'] },
  )
}

describe('TicketsView', () => {
  it('should open on the running sprint, the work beside it with the running sprint marked', async () => {
    renderTab('s1')

    expect(await screen.findByText('Sprint page sp1')).toBeInTheDocument()
    const work = screen.getByRole('navigation', { name: 'Work' })
    expect(work).toHaveTextContent('Backlog')
    expect(work).toHaveTextContent('Editor fixes')
    expect(screen.getByRole('button', { name: /Editor fixes/ })).toHaveAttribute('aria-current', 'page')
  })

  it('should move between the backlog and every sprint in the tab, leaving the address alone, and keep where it was', async () => {
    const first = renderTab('s2')

    await userEvent.click(await screen.findByRole('button', { name: 'Backlog' }))
    expect(screen.getByText('The backlog board')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'All sprints' }))
    expect(screen.getByText('Every sprint')).toBeInTheDocument()
    expect(first.router.state.location.pathname).toBe('/w1/projects/p1/chat')
    first.unmount()

    renderTab('s2')
    expect(await screen.findByText('Every sprint')).toBeInTheDocument()
  })

  it('should list the tickets this chat works from the panel, and open one whole', async () => {
    renderTab('s3')

    await userEvent.click(await screen.findByRole('button', { name: /This chat/ }))
    await userEvent.click(screen.getByText('Show the version'))

    expect(await screen.findByRole('button', { name: 'Back' })).toBeInTheDocument()
  })

  it('should open a ticket whole, add it to the chat from there, and go back to the work', async () => {
    const onPick = vi.fn()
    renderTab('s4', onPick)

    await userEvent.click(await screen.findByRole('button', { name: /This chat/ }))
    await userEvent.click(screen.getByText('Show the version'))
    await userEvent.click(await screen.findByRole('button', { name: 'Add to chat' }))
    expect(onPick).toHaveBeenCalledWith({ key: 't2', id: 't2', code: 'S1-007', title: 'Show the version' })

    await userEvent.click(screen.getByRole('button', { name: 'Back' }))
    await userEvent.click(await screen.findByRole('button', { name: /Editor fixes/ }))
    expect(screen.getByText('Sprint page sp1')).toBeInTheDocument()
  })
})
