import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import type { ActiveRun } from '../../queries/tasks'
import { ProjectLinksProvider } from '../../project-links'
import { TEST_PROJECT_LINKS, TestProjectLinks } from '../../project-links/test-project-links'
import { TaskHoverPreview } from '../task-hover-preview'

// The preview's wait is the product's, not the tests'.
vi.mock('../task-hover-preview/task-preview-delay', () => ({ TASK_PREVIEW_DELAY: 0 }))

const RUN: ActiveRun = {
  runId: 'r',
  taskId: 't',
  sprintId: 's1',
  taskCode: 'TDNTY-004',
  taskTitle: 'The administrator sees the paperwork',
  agentSlug: 'maya',
  kind: 'implement',
  state: 'running',
  ownerId: null,
  ownerName: '',
  sandboxState: 'ready',
  conversationId: null,
  since: null,
}

const row = (description: string) => ({
  task: {
    id: 't',
    code: 'TDNTY-004',
    title: 'The administrator sees the paperwork',
    status: 'in_review',
    description,
  } as Task,
  run: null,
  teammate: null,
})

const { taskStudio: _studio, ...WITHOUT_STUDIO } = TEST_PROJECT_LINKS
const useLinksWithoutStudio = () => WITHOUT_STUDIO

describe('TaskHoverPreview', () => {
  it("should show the task's brief, read as written, when rested on", async () => {
    const { user } = render(
      <TestProjectLinks>
        <TaskHoverPreview row={row('Only the **metadata**, never the contents.')}>
          <button type="button">The row</button>
        </TaskHoverPreview>
      </TestProjectLinks>,
    )

    await user.hover(screen.getByRole('button', { name: 'The row' }))

    expect(await screen.findByText('metadata')).toHaveProperty('tagName', 'STRONG')
    expect(screen.getByText('TDNTY-004')).toBeInTheDocument()
    expect(screen.getByText('In review')).toBeInTheDocument()
  })

  it("should keep a locked task's brief back and say it is locked", async () => {
    const locked = {
      ...row('The **secret** plan.'),
      task: { ...row('The **secret** plan.').task, status: 'todo', is_locked: true } as Task,
    }
    const { user } = render(
      <TestProjectLinks>
        <TaskHoverPreview row={locked}>
          <button type="button">The row</button>
        </TaskHoverPreview>
      </TestProjectLinks>,
    )

    await user.hover(screen.getByRole('button', { name: 'The row' }))

    expect(await screen.findByText('This task opens once the work before it is done')).toBeInTheDocument()
    expect(screen.getByText('Locked')).toBeInTheDocument()
    expect(screen.queryByText('secret')).not.toBeInTheDocument()
  })

  it('should show the work in progress and open the studio from it', async () => {
    const { user } = render(
      <TestProjectLinks>
        <TaskHoverPreview row={{ ...row('A brief.'), run: RUN }}>
          <button type="button">The row</button>
        </TaskHoverPreview>
      </TestProjectLinks>,
    )

    await user.hover(screen.getByRole('button', { name: 'The row' }))

    expect(await screen.findByRole('link', { name: /Open studio/ })).toHaveAttribute(
      'href',
      expect.stringContaining('/sprints/s1/tasks/t/studio'),
    )
    expect(screen.getByText(/^A teammate:/)).toBeInTheDocument()
  })

  it('should offer no studio while nobody is on the task', async () => {
    const { user } = render(
      <TestProjectLinks>
        <TaskHoverPreview row={row('A brief.')}>
          <button type="button">The row</button>
        </TaskHoverPreview>
      </TestProjectLinks>,
    )

    await user.hover(screen.getByRole('button', { name: 'The row' }))

    await screen.findByText('A brief.')
    expect(screen.queryByRole('link', { name: /Open studio/ })).not.toBeInTheDocument()
  })

  it('should offer no studio where the app has none', async () => {
    const { user } = render(
      <ProjectLinksProvider useLinks={useLinksWithoutStudio}>
        <TaskHoverPreview row={{ ...row('A brief.'), run: RUN }}>
          <button type="button">The row</button>
        </TaskHoverPreview>
      </ProjectLinksProvider>,
    )

    await user.hover(screen.getByRole('button', { name: 'The row' }))

    expect(await screen.findByText(/^A teammate:/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Open studio/ })).not.toBeInTheDocument()
  })

  it('should say so when the task has no brief yet', async () => {
    const { user } = render(
      <TestProjectLinks>
        <TaskHoverPreview row={row('')}>
          <button type="button">The row</button>
        </TaskHoverPreview>
      </TestProjectLinks>,
    )

    await user.hover(screen.getByRole('button', { name: 'The row' }))

    expect(await screen.findByText('No brief yet.')).toBeInTheDocument()
  })
})
