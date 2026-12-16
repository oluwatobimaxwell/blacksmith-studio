import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { TestProjectLinks } from '../../project-links/test-project-links'
import { TaskLinks } from '../task-links'

// The preview's wait is the product's, not the tests'.
vi.mock('../../task-runs/task-hover-preview/task-preview-delay', () => ({ TASK_PREVIEW_DELAY: 0 }))

function task(over: Partial<Task>): Task {
  return { id: 't1', sprint: 's1', waits_on: [], needed_by: [], ...over } as Task
}

const hrefOf = (link: { id: string }) => `/sprints/s1/tasks/${link.id}`

describe('TaskLinks', () => {
  it('should list what the task waits on and what waits on it, each a link to that task', () => {
    render(
      <TaskLinks
        hrefOf={hrefOf}
        rows={new Map()}
        task={task({
          waits_on: [{ id: 'a', code: 'PAY-1', title: 'Checkout page', status: 'done' }],
          needed_by: [{ id: 'b', code: 'PAY-3', title: 'Refunds', status: 'todo' }],
        })}
      />,
    )

    expect(screen.getByRole('link', { name: /Checkout page/ })).toHaveAttribute('href', '/sprints/s1/tasks/a')
    expect(screen.getByRole('link', { name: /Refunds/ })).toHaveAttribute('href', '/sprints/s1/tasks/b')
    expect(screen.getByText('Waits on')).toBeInTheDocument()
    expect(screen.getByText('Needed by')).toBeInTheDocument()
  })

  it('should show nothing for a task with no links', () => {
    render(<TaskLinks hrefOf={hrefOf} rows={new Map()} task={task({})} />)

    expect(screen.queryByText('Linked tasks')).not.toBeInTheDocument()
  })

  it('should open the same preview as the sidebar when a linked task is rested on', async () => {
    const linked = { id: 'a', code: 'PAY-1', title: 'Checkout page', status: 'done' } as const
    const rows = new Map([
      ['a', { task: { ...linked, description: 'A **card** form.' } as Task, run: null, teammate: null }],
    ])
    const { user } = render(
      <TestProjectLinks>
        <TaskLinks hrefOf={hrefOf} rows={rows} task={task({ waits_on: [linked] })} />
      </TestProjectLinks>,
    )

    await user.hover(screen.getByRole('link', { name: /Checkout page/ }))

    expect(await screen.findByText('card')).toHaveProperty('tagName', 'STRONG')
  })
})
