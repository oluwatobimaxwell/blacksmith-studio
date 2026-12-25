import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { TaskLinks } from '../task-links'

function task(over: Partial<Task>): Task {
  return { id: 't1', sprint: 's1', waits_on: [], needed_by: [], ...over } as Task
}

const hrefOf = (link: { id: string }) => `/sprints/s1/tasks/${link.id}`

describe('TaskLinks', () => {
  it('should list what the task waits on and what waits on it, each a link to that task', () => {
    render(
      <TaskLinks
        hrefOf={hrefOf}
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
    render(<TaskLinks hrefOf={hrefOf} task={task({})} />)

    expect(screen.queryByText('Linked tasks')).not.toBeInTheDocument()
  })
})
