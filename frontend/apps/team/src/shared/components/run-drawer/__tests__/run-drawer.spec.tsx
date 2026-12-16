import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { ActiveReview } from '@blacksmith/common/github'
import { ReviewSet } from '@blacksmith/common/review-drawer'
import type { ActiveRun } from '@/api/hooks/tasks'
import { RunDrawer } from '../run-drawer'
import { RunSet } from '../run-set'
import { WorkSet } from '../work-set'

function run(id: string, over: Partial<ActiveRun> = {}): ActiveRun {
  return {
    runId: id,
    taskId: `t-${id}`,
    sprintId: 's1',
    taskCode: 'ATL-7',
    taskTitle: 'A half-finished form is still there on Thursday',
    agentSlug: 'maya',
    kind: 'implement',
    state: 'running',
    ownerId: null,
    ownerName: '',
    sandboxState: 'ready',
    conversationId: null,
    since: null,
    ...over,
  }
}

function review(over: Partial<ActiveReview> = {}): ActiveReview {
  return {
    prNumber: 19,
    taskId: 't9',
    sprintId: 's1',
    taskCode: 'ATL-9',
    state: 'reviewing',
    since: null,
    steps: [],
    ...over,
  }
}

function show(runs: ActiveRun[], reviews: ActiveReview[] = []) {
  const work = new WorkSet(new RunSet(runs), new ReviewSet(reviews))
  render(
    <RunDrawer
      isOpen
      onClose={vi.fn()}
      work={work}
      projectId="p1"
      repoFullName="acme/app"
      taskHref={(sprintId, taskId) => `/sprints/${sprintId}/tasks/${taskId}`}
    />,
  )
}

describe('RunDrawer', () => {
  it('should list who is working and who is waiting apart', () => {
    show([run('a'), run('b', { state: 'queued', taskTitle: 'Clear the cache' })])

    expect(screen.getByText('Working now')).toBeInTheDocument()
    expect(screen.getByText('Up next')).toBeInTheDocument()
    expect(screen.getByText('Clear the cache')).toBeInTheDocument()
  })

  it("should open the ticket's studio from a row", () => {
    show([run('a')])

    expect(screen.getByRole('link', { name: /Agent on A half-finished form/ })).toHaveAttribute(
      'href',
      expect.stringContaining('/tasks/t-a/studio'),
    )
  })

  it('should say so when nobody is working', () => {
    show([])

    expect(screen.getAllByText('Nobody is working right now').length).toBeGreaterThan(0)
  })

  it('should list reviews beside the tickets, each with the way to stop it', () => {
    show([run('a')], [review()])

    expect(screen.getByText('Reviews')).toBeInTheDocument()
    expect(screen.getByText('PR #19')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open the task' })).toHaveAttribute('href', '/sprints/s1/tasks/t9')
    expect(screen.getByRole('button', { name: /stop review/i })).toBeInTheDocument()
  })

  it('should say so rather than offer a dead link for a pull request no ticket owns', () => {
    show([], [review({ taskId: null, sprintId: null, taskCode: '' })])

    expect(screen.getByText(/not linked to a task/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Open the task' })).not.toBeInTheDocument()
  })
})
