import { ticketBranch } from '../../utils/studio-branch'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render, stubCanvasText, textAcrossElements } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { FileDiff } from '../components/file-diff'

const local = vi.hoisted(() => vi.fn())
const prFiles = vi.hoisted(() => vi.fn())

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatChanges: (target: { taskId: string }, push: string | null = null) =>
    prFiles({ taskId: target.taskId, push, machine: !push }),
  useChatFileChange: local,
  useChatReviews: () => ({ data: [] }),
}))

stubCanvasText()

const task = { id: 't1', github_pr_number: null } as unknown as Task
const FILE = {
  path: 'api/views.py',
  status: 'modified',
  additions: 1,
  deletions: 1,
  patch: '@@ -1 +1 @@\n-a = 1\n+a = 2',
}

describe('FileDiff', () => {
  it('should show the file as the branch has it on the server, with no pull request yet', () => {
    local.mockReturnValue({ data: FILE, isLoading: false })
    prFiles.mockReturnValue({ data: undefined, isLoading: false, errorMessage: null })

    render(<FileDiff work={ticketBranch(task)} path="api/views.py" />)

    expect(screen.getByText('views.py')).toBeInTheDocument()
    expect(screen.getByText(textAcrossElements('a = 2'))).toBeInTheDocument()
  })

  it('should fall back to the pull request when the server cannot say', () => {
    local.mockReturnValue({ data: undefined, isLoading: false })
    prFiles.mockReturnValue({ data: [FILE], isLoading: false, errorMessage: null })

    render(<FileDiff work={ticketBranch({ ...task, github_pr_number: 2 } as Task)} path="api/views.py" />)

    expect(screen.getByText('views.py')).toBeInTheDocument()
  })

  it('should say when the change cannot be shown', () => {
    local.mockReturnValue({ data: undefined, isLoading: false })
    prFiles.mockReturnValue({ data: undefined, isLoading: false, errorMessage: null })

    render(<FileDiff work={ticketBranch(task)} path="api/views.py" />)

    expect(screen.getByText('This change can’t be shown')).toBeInTheDocument()
    expect(screen.getByText(/isn’t on the branch yet/)).toBeInTheDocument()
  })

  it('should say why a path kept cut short cannot be found', () => {
    local.mockReturnValue({ data: undefined, isLoading: false })
    prFiles.mockReturnValue({ data: undefined, isLoading: false, errorMessage: null })

    render(<FileDiff work={ticketBranch(task)} path="frontend/src/intake-compl…" />)

    expect(screen.getByText(/kept its path cut short/)).toBeInTheDocument()
  })

  it('should say a new file is empty rather than that it has no diff', () => {
    local.mockReturnValue({
      data: { ...FILE, status: 'added', additions: 0, deletions: 0, patch: '' },
      isLoading: false,
    })
    prFiles.mockReturnValue({ data: undefined, isLoading: false, errorMessage: null })

    render(<FileDiff work={ticketBranch(task)} path="api/__init__.py" />)

    expect(screen.getByText('An empty file')).toBeInTheDocument()
  })
})
