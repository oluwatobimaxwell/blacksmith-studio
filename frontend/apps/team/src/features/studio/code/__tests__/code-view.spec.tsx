import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { CodeView } from '../components/code-view'
import { ticketBranch } from '../../utils/studio-branch'

const { useCodebaseEntries, useCodebaseFile, useTaskBranchSearch } = vi.hoisted(() => ({
  useCodebaseEntries: vi.fn(),
  useCodebaseFile: vi.fn(),
  useTaskBranchSearch: vi.fn(),
}))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatChanges: () => ({
    data: [
      { path: 'api/views.py', status: 'modified', additions: 3, deletions: 1, patch: '@@ -1 +1 @@\n-a\n+b' },
      { path: 'old.py', status: 'removed', additions: 0, deletions: 9, patch: '@@ -1 +0,0 @@\n-x' },
    ],
    isLoading: false,
    errorMessage: null,
  }),
  useChatCodeSearch: (target: { taskId: string }, args: object) =>
    useTaskBranchSearch({ taskId: target.taskId, ...args }),
  useChatReviews: () => ({ data: [] }),
}))
vi.mock('@/api/ws-v2', async (original) => ({
  ...(await original<object>()),
  useLiveBranchSync: () => null,
}))
vi.mock('@blacksmith/common/queries/projects', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useCodebaseEntries,
  useCodebaseFile,
}))

const task = { id: 't-1', github_branch: 'feat/t', github_pr_number: null } as unknown as Task

const NO_SEARCH = { data: undefined, isFetching: false, errorMessage: null }
const FOUND = {
  data: {
    query: 'limit',
    scope: 'branch',
    total: 2,
    truncated: false,
    files: [
      {
        path: 'api/limits.py',
        truncated: false,
        matches: [
          { line: 3, text: 'MAX_LIMIT = 100' },
          { line: 9, text: 'limit = MAX_LIMIT' },
        ],
      },
    ],
  },
  isFetching: false,
  errorMessage: null,
}

describe('CodeView', () => {
  beforeEach(() => {
    useTaskBranchSearch.mockReturnValue(NO_SEARCH)
  })

  it("should show the ticket's branch as a tree, with what changed, and open a file beside it with its changed lines marked", async () => {
    useCodebaseEntries.mockImplementation((_source: unknown, path: string) => ({
      data:
        path === ''
          ? { path: '', entries: [{ name: 'api', type: 'dir', size_bytes: 0 }], truncated: false }
          : { path: 'api', entries: [{ name: 'views.py', type: 'file', size_bytes: 10 }], truncated: false },
      isLoading: false,
      errorMessage: null,
    }))
    useCodebaseFile.mockReturnValue({
      data: { path: 'api/views.py', content: 'x = 1\n', lines: 2, size_bytes: 6 },
      isLoading: false,
      errorMessage: null,
    })
    render(<CodeView work={ticketBranch(task)} />)

    expect(useCodebaseEntries).toHaveBeenCalledWith({ taskId: 't-1' }, '')
    expect(screen.getByText('Pick a file')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^api/ }))
    await userEvent.click(await screen.findByRole('button', { name: /views\.py/ }))

    expect(screen.getAllByText('+3')).toHaveLength(2)
    expect(useCodebaseFile).toHaveBeenCalledWith({ taskId: 't-1' }, 'api/views.py')
    expect(document.querySelectorAll('[data-marked]')).toHaveLength(1)
  })

  it('should offer to open the first changed file before one is picked', async () => {
    useCodebaseEntries.mockReturnValue({
      data: { path: '', entries: [], truncated: false },
      isLoading: false,
      errorMessage: null,
    })
    useCodebaseFile.mockReturnValue({ data: undefined, isLoading: true, errorMessage: null })
    render(<CodeView work={ticketBranch(task)} />)

    await userEvent.click(screen.getByRole('button', { name: 'Open the first changed file' }))

    expect(useCodebaseFile).toHaveBeenCalledWith({ taskId: 't-1' }, 'api/views.py')
  })

  it("should show what a search finds in the tree's place, and open a file at the line picked", async () => {
    useCodebaseEntries.mockReturnValue({
      data: { path: '', entries: [{ name: 'api', type: 'dir', size_bytes: 0 }], truncated: false },
      isLoading: false,
      errorMessage: null,
    })
    useCodebaseFile.mockReturnValue({ data: undefined, isLoading: true, errorMessage: null })
    useTaskBranchSearch.mockReturnValue(FOUND)
    render(<CodeView work={ticketBranch(task)} />)

    await userEvent.type(screen.getByRole('textbox', { name: 'Search the code' }), 'limit')

    expect(await screen.findByText(/2 results in 1 file/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^api/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^9/ }))
    expect(useCodebaseFile).toHaveBeenLastCalledWith({ taskId: 't-1' }, 'api/limits.py')
  })

  it('should hide the results to look through the files, keeping the search, and show them again', async () => {
    useCodebaseEntries.mockReturnValue({
      data: { path: '', entries: [{ name: 'api', type: 'dir', size_bytes: 0 }], truncated: false },
      isLoading: false,
      errorMessage: null,
    })
    useTaskBranchSearch.mockReturnValue(FOUND)
    render(<CodeView work={ticketBranch(task)} />)

    await userEvent.type(screen.getByRole('textbox', { name: 'Search the code' }), 'limit')
    await userEvent.click(await screen.findByRole('button', { name: 'Hide results' }))

    expect(screen.getByRole('button', { name: /^api/ })).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Search the code' })).toHaveValue('limit')
    await userEvent.click(screen.getByRole('button', { name: 'Show results' }))
    expect(await screen.findByText(/2 results in 1 file/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hide results' })).toBeInTheDocument()
  })

  it('should offer no results to hide until something is searched for', () => {
    useCodebaseEntries.mockReturnValue({
      data: { path: '', entries: [], truncated: false },
      isLoading: false,
      errorMessage: null,
    })
    render(<CodeView work={ticketBranch(task)} />)

    expect(screen.queryByRole('button', { name: 'Hide results' })).not.toBeInTheDocument()
  })
})
