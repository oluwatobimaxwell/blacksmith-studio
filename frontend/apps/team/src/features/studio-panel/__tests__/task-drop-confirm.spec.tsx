import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { TaskDropConfirm } from '../components/task-drop-confirm'
import type { PanelTaskDrop } from '../hooks/use-panel-task-drop'

vi.mock('@/api/hooks/tasks', () => ({
  useTaskDetail: () => ({
    data: {
      id: 't-1',
      status: 'todo',
      code: 'S1-004',
      title: 'Add the logout button',
      assignee_user: null,
      assignee_user_brief: null,
      assignee_agent_slug: '',
    },
    isLoading: false,
  }),
  useAssignTask: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('@/api/hooks/ai', () => ({ useAgent: () => ({ data: undefined }) }))

describe('TaskDropConfirm', () => {
  it('should attach the ticket to the message, say what sending starts, and start it with the note written', async () => {
    const drop = { droppedId: 't-1', start: vi.fn(), cancel: vi.fn(), isStarting: false } as unknown as PanelTaskDrop
    render(<TaskDropConfirm projectId="p1" drop={drop} />)

    expect(screen.getByText('Add the logout button')).toBeInTheDocument()
    expect(screen.getByText('The agent works it on a branch of its own, ending in a pull request.')).toBeInTheDocument()
    expect(screen.getByText('Unassigned')).toBeInTheDocument()
    await userEvent.type(screen.getByPlaceholderText('Anything to add? Then send to start work…'), 'Keep it small')
    await userEvent.click(screen.getByRole('button', { name: 'Start work' }))

    expect(drop.start).toHaveBeenCalledWith({ text: 'Keep it small', attachments: [] })
  })

  it('should start nothing when the ticket is taken off', async () => {
    const drop = { droppedId: 't-1', start: vi.fn(), cancel: vi.fn(), isStarting: false } as unknown as PanelTaskDrop
    render(<TaskDropConfirm projectId="p1" drop={drop} />)

    await userEvent.click(screen.getByRole('button', { name: 'Take the ticket off' }))

    expect(drop.cancel).toHaveBeenCalled()
    expect(drop.start).not.toHaveBeenCalled()
  })
})
