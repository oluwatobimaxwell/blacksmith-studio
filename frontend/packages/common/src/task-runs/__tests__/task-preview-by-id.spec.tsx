import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { TestProjectLinks } from '../../project-links/test-project-links'
import { TaskPreviewById } from '../task-hover-preview'

// The preview's wait is the product's, not the tests'.
vi.mock('../task-hover-preview/task-preview-delay', () => ({ TASK_PREVIEW_DELAY: 0 }))

const reads = vi.hoisted(() => ({ ids: [] as string[] }))
vi.mock('../../queries/tasks', async (actual) => ({
  ...(await actual<typeof import('../../queries/tasks')>()),
  useTaskDetail: ({ taskId }: { taskId: string }) => {
    reads.ids.push(taskId)
    return {
      data: {
        id: taskId,
        code: 'S1-002',
        title: 'Keep the error message',
        status: 'in_review',
        description: 'Keep the **backend** words.',
      },
    }
  },
}))

describe('TaskPreviewById', () => {
  it('should read the task only once rested on, and show it', async () => {
    const { user } = render(
      <TestProjectLinks>
        <TaskPreviewById taskId="t2">
          <button type="button">The row</button>
        </TaskPreviewById>
      </TestProjectLinks>,
    )
    expect(reads.ids).toEqual([])

    await user.hover(screen.getByRole('button', { name: 'The row' }))

    expect(await screen.findByText('backend')).toHaveProperty('tagName', 'STRONG')
    expect(screen.getByText('S1-002')).toBeInTheDocument()
    expect(reads.ids).toContain('t2')
  })
})
