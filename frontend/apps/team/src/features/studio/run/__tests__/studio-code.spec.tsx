import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render, stubCanvasText, textAcrossElements } from '@blacksmith/test-utils'
import type { Task, TaskPrFile } from '@blacksmith/api'
import { StudioCode } from '../components/studio-code'
import { ticketBranch } from '../../utils/studio-branch'

const prFiles = vi.hoisted(() => vi.fn())
const reviews = vi.hoisted(() => vi.fn((): { data: unknown[] } => ({ data: [] })))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatChanges: (target: { taskId: string }, push: string | null = null) =>
    prFiles({ taskId: target.taskId, push, machine: !push }),
  useChatReviews: reviews,
}))

stubCanvasText()

function task(over: Partial<Task> = {}): Task {
  return { id: 't1', github_pr_number: 2, ...over } as Task
}

const FILE = {
  path: 'backend/apps/reviews/views.py',
  status: 'modified',
  additions: 1,
  deletions: 1,
  patch: '@@ -1,1 +1,1 @@\n-old = 1\n+new = 2',
} as TaskPrFile

describe('StudioCode', () => {
  it('should show each changed file with its diff', () => {
    prFiles.mockReturnValue({ data: [FILE], isLoading: false, errorMessage: null })

    render(<StudioCode work={ticketBranch(task())} />)

    expect(screen.getByText('views.py')).toBeInTheDocument()
    expect(screen.getByText(textAcrossElements('new = 2'))).toBeInTheDocument()
    expect(screen.getByText('1 file')).toBeInTheDocument()
  })

  it('should say there is nothing yet when neither the sandbox nor a branch has a change', () => {
    prFiles.mockReturnValue({ data: [], isLoading: false, errorMessage: null })

    render(<StudioCode work={ticketBranch(task({ github_pr_number: null, github_branch: '' }))} />)

    expect(screen.getByText('No changes yet')).toBeInTheDocument()
    expect(prFiles).toHaveBeenLastCalledWith({ taskId: 't1', push: null, machine: true })
  })

  it("should show the sandbox's change before anything is pushed", () => {
    prFiles.mockReturnValue({
      data: [{ path: 'notes.md', status: 'added', additions: 1, deletions: 0, patch: '@@ -0,0 +1 @@\n+hi', sha: 's' }],
      isLoading: false,
      errorMessage: null,
    })

    render(<StudioCode work={ticketBranch(task({ github_pr_number: null, github_branch: '' }))} />)

    expect(screen.queryByText('No changes yet')).not.toBeInTheDocument()
  })

  it('should read the branch’s change before a pull request is open', () => {
    prFiles.mockReturnValue({ data: [], isLoading: false, errorMessage: null })

    render(<StudioCode work={ticketBranch(task({ github_pr_number: null, github_branch: 'feat/a' }))} />)

    expect(prFiles).toHaveBeenLastCalledWith({ taskId: 't1', push: null, machine: true })
  })

  it('should say when the changes could not be loaded', () => {
    prFiles.mockReturnValue({ data: undefined, isLoading: false, errorMessage: 'GitHub is not answering.' })

    render(<StudioCode work={ticketBranch(task())} />)

    expect(screen.getByText('GitHub is not answering.')).toBeInTheDocument()
  })
})

describe('StudioCode · the review', () => {
  // Which line a note lands on is `placeNotes`' to test; the viewer
  // draws line notes only once it has laid itself out, which jsdom does not.
  it('should count the reviewer’s notes on a file', () => {
    prFiles.mockReturnValue({ data: [FILE], isLoading: false, errorMessage: null })
    reviews.mockReturnValue({
      data: [
        {
          findings: [
            {
              file: 'backend/apps/reviews/views.py',
              line: 1,
              severity: 'high',
              summary: 'This drops the old value without saying so.',
            },
          ],
        },
      ],
    })

    render(<StudioCode work={ticketBranch(task())} />)

    expect(screen.getByText('1 note')).toBeInTheDocument()
  })

  it('should keep a note whose line the diff does not show', () => {
    prFiles.mockReturnValue({ data: [FILE], isLoading: false, errorMessage: null })
    reviews.mockReturnValue({
      data: [
        { findings: [{ file: 'backend/apps/reviews/views.py', line: 90, severity: 'low', summary: 'Far away.' }] },
      ],
    })

    render(<StudioCode work={ticketBranch(task())} />)

    expect(screen.getByText('Far away.')).toBeInTheDocument()
  })
})
