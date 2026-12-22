import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import type { TaskView } from '../../hooks/use-task-view'
import { TicketActions } from '../ticket-actions'

const project = vi.hoisted(() => ({ can_manage_sprints: true }))
const copy = vi.hoisted(() => vi.fn())
vi.mock('@/shared/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/hooks')>()),
  useCurrentProject: () => ({ project, projectId: 'p1' }),
  useCopyWithToast: () => copy,
  useTaskDeletePrompt: () => ({ canDelete: () => false, open: vi.fn(), dialog: null }),
}))

// What reaches the clipboard is the serialiser's business, with its own tests; this checks the menu hands it the ticket.
const asMarkdown = vi.hoisted(() => vi.fn(() => '# stub'))
vi.mock('../../utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils')>()),
  taskAsMarkdown: asMarkdown,
}))

const TASK = { id: 't1', code: 'ATL-7', title: 'Add the reviews endpoint', status: 'todo' } as Task

function view(over: Partial<TaskView> = {}): TaskView {
  return { task: TASK, sprintId: 's1', isReadOnly: false, ...over } as TaskView
}

async function openMenu(over: Partial<TaskView> = {}) {
  // The menu marks its labels `pointer-events: none` while it animates open.
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  render(<TicketActions view={view(over)} onDeleted={vi.fn()} />)
  await user.click(screen.getByRole('button', { name: 'Ticket actions' }))
  await screen.findByText('Copy ticket code')
  return user
}

describe('TicketActions', () => {
  beforeEach(() => {
    project.can_manage_sprints = true
    copy.mockClear()
    asMarkdown.mockClear()
  })

  it('should let someone who plans the sprints edit and move the ticket', async () => {
    const user = await openMenu()

    expect(screen.getByText('Edit ticket')).toBeInTheDocument()
    await user.click(screen.getByText('Move ticket'))

    expect(await screen.findByRole('dialog', { name: 'Move ticket' })).toBeInTheDocument()
  })

  it('should not let anyone else change it', async () => {
    project.can_manage_sprints = false
    await openMenu()

    expect(screen.queryByText('Edit ticket')).not.toBeInTheDocument()
    expect(screen.queryByText('Move ticket')).not.toBeInTheDocument()
  })

  it('should not let it be changed on a sprint that has ended', async () => {
    await openMenu({ isReadOnly: true })

    expect(screen.queryByText('Edit ticket')).not.toBeInTheDocument()
    expect(screen.queryByText('Move ticket')).not.toBeInTheDocument()
  })

  it("should copy the ticket's own address, not the chat it is open in", async () => {
    const user = await openMenu()

    await user.click(screen.getByText('Copy link to this ticket'))

    await waitFor(() =>
      expect(copy).toHaveBeenCalledWith(expect.stringMatching(/\/projects\/[^/]+\/sprints\/s1\/tasks\/t1$/), 'Link'),
    )
  })

  it('should copy the code alone, and the whole ticket as Markdown apart', async () => {
    const user = await openMenu()

    await user.click(screen.getByText('Copy ticket code'))
    expect(copy).toHaveBeenCalledWith('ATL-7', 'Code')
    expect(asMarkdown).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Ticket actions' }))
    await user.click(await screen.findByText('Copy ticket as Markdown'))
    await waitFor(() => expect(asMarkdown).toHaveBeenCalledWith(TASK))
  })
})
