import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render, stubCanvasText, textAcrossElements } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { ChangesView } from '../components/changes/changes-view'
import { CodeCommentsContext } from '../../code/components/code-comments/code-comments-context'
import { ticketBranch } from '../../utils/studio-branch'

const { useTaskPrFiles, undo, openActions } = vi.hoisted(() => ({
  useTaskPrFiles: vi.fn(),
  undo: vi.fn(),
  openActions: vi.fn(),
}))

vi.mock('../../composer/components/quick-actions-request-context', () => ({
  useQuickActionsRequestContext: () => ({ open: openActions }),
}))

const BRANCH_FILES = [
  {
    path: 'api/views.py',
    status: 'modified',
    additions: 3,
    deletions: 1,
    patch: '@@ -1 +1 @@\n-a\n+brandnew = 1',
    sha: 'v1',
  },
  { path: 'old.py', status: 'removed', additions: 0, deletions: 9, patch: '@@ -1 +0,0 @@\n-oldline = 2', sha: '' },
]
const TURN_FILES = [
  {
    path: 'api/views.py',
    status: 'modified',
    additions: 1,
    deletions: 0,
    patch: '@@ -1 +1 @@\n+turnline = 3',
    sha: 'v1',
  },
]
const PUSHES = [
  { id: 'p2', commit_sha: 'b', before_sha: 'a', pushed_at: new Date().toISOString(), asked: 'Style the button' },
  { id: 'p1', commit_sha: 'a', before_sha: '', pushed_at: new Date().toISOString(), asked: 'Add the logout button' },
]

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatChanges: (target: { taskId: string }, push: string | null = null) =>
    useTaskPrFiles({ taskId: target.taskId, push, machine: !push }),
  useChatReviews: () => ({ data: [] }),
  useChatPushes: () => ({ data: PUSHES }),
  useUndoChatPush: () => ({ mutate: undo, isPending: false }),
}))

stubCanvasText()

const task = { id: 't-1', github_branch: 'feat/t', github_pr_number: null } as unknown as Task
const comments = { teammate: { name: 'Maya', avatarUrl: null }, send: vi.fn(), attach: vi.fn(), attachNotes: vi.fn() }

function show(ticket: Task | null = null) {
  const view = () => (
    <CodeCommentsContext.Provider value={comments}>
      <ChangesView work={ticketBranch(task)} task={ticket} />
    </CodeCommentsContext.Provider>
  )
  const shown = render(view())
  return { redraw: () => shown.rerender(view()) }
}

describe('ChangesView', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useTaskPrFiles.mockImplementation(({ push }: { push: string | null }) => ({
      data: push ? TURN_FILES : BRANCH_FILES,
      isLoading: false,
      errorMessage: null,
    }))
  })

  it('should list the changed files beside every diff, then show one on its own', async () => {
    show()

    expect(screen.getByRole('button', { name: /All files/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'old.py' })[0]).toHaveTextContent('D')
    expect(screen.getByText(textAcrossElements('brandnew = 1'))).toBeInTheDocument()

    await userEvent.click(screen.getAllByRole('button', { name: 'old.py' })[0]!)

    expect(screen.getByText(textAcrossElements('oldline = 2'))).toBeInTheDocument()
    expect(screen.queryByText(textAcrossElements('brandnew = 1'))).not.toBeInTheDocument()
  })

  it('should show what one turn pushed on its own, with what it was asked', async () => {
    show()

    await userEvent.click(screen.getByRole('button', { name: /All changes on the branch/ }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /Turn 2/ }))

    expect(screen.getByText(/What turn 2 changed/)).toBeInTheDocument()
    expect(screen.getByText('“Style the button”')).toBeInTheDocument()
    expect(screen.getByText(textAcrossElements('turnline = 3'))).toBeInTheDocument()
    expect(useTaskPrFiles).toHaveBeenLastCalledWith(expect.objectContaining({ push: 'p2' }))
  })

  it('should ask the teammate to undo a turn once the reader confirms', async () => {
    show()

    await userEvent.click(screen.getByRole('button', { name: /All changes on the branch/ }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /Turn 1/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Undo this turn' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Undo this turn' }))

    expect(undo).toHaveBeenCalledWith('p1', expect.anything())
  })

  it('should count a file as viewed once ticked, and no longer once it changes', async () => {
    const { redraw } = show()

    expect(screen.getByText('0 of 2 viewed')).toBeInTheDocument()
    for (const tick of screen.getAllByRole('checkbox', { name: 'Viewed' })) await userEvent.click(tick)
    expect(screen.getByText('All 2 viewed')).toBeInTheDocument()

    useTaskPrFiles.mockImplementation(() => ({
      data: [{ ...BRANCH_FILES[0], sha: 'v2' }, BRANCH_FILES[1]],
      isLoading: false,
      errorMessage: null,
    }))
    // The branch read again, as its push does.
    redraw()
    expect(await screen.findByText('1 of 2 viewed')).toBeInTheDocument()
  })

  describe('the code review', () => {
    const reviewed = (latest_review_result: string | null) =>
      ({ ...task, latest_review_result, github_pr_url: 'https://github.com/o/r/pull/7' }) as unknown as Task

    it('should offer to request one not yet asked for, in the chat beside the page', async () => {
      show(reviewed(null))

      expect(screen.getByText('Not requested')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Request a code review' }))

      expect(openActions).toHaveBeenCalledWith('code review')
    })

    it('should say plainly once the code is approved, offering nothing more to do', () => {
      show(reviewed('approved'))

      expect(screen.getByText('Approved')).toBeInTheDocument()
      expect(screen.getByText('The code is approved')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /review/i })).toBeNull()
      expect(screen.getByRole('link', { name: /Read it on the pull request/ })).toHaveAttribute(
        'href',
        'https://github.com/o/r/pull/7',
      )
    })

    it('should show no review in a chat with no ticket', () => {
      show(null)

      expect(screen.queryByText('Code review')).toBeNull()
    })
  })

  it('should ask for the change to be built when the branch has none, in the chat beside the page', async () => {
    useTaskPrFiles.mockImplementation(() => ({ data: [], isLoading: false, errorMessage: null }))
    show()

    expect(screen.getByText('No changes yet')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Build it' }))

    expect(openActions).toHaveBeenCalledWith('build')
  })
})
