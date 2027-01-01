import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { CodeCommentsContext } from '../components/code-comments/code-comments-context'
import { CodeView } from '../components/code-view'
import { SAVE_ANSWER_MS } from '../utils/file-save-copy'
import { studioActions } from '@/stores'
import { ticketBranch } from '../../utils/studio-branch'

const { useCodebaseFile, saveFile, liveSave, branchSync } = vi.hoisted(() => ({
  useCodebaseFile: vi.fn(),
  saveFile: vi.fn(),
  liveSave: { current: null as object | null },
  branchSync: { current: { sandbox_id: 'sb-1' } as object | null },
}))

vi.mock('@blacksmith/ui-kit', async (original) => ({
  ...(await original<object>()),
  preloadSourceEditor: vi.fn(),
  SourceEditor: ({ value, onChange }: { value: string; onChange: (text: string) => void }) => (
    <textarea aria-label="Source" value={value} onChange={(event) => onChange(event.target.value)} />
  ),
  SourceDiff: ({ original, modified }: { original: string; modified: string }) => (
    <div>
      <pre data-testid="theirs">{original}</pre>
      <pre data-testid="mine">{modified}</pre>
    </div>
  ),
}))
vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatChanges: () => ({ data: [], isLoading: false, errorMessage: null }),
  useChatCodeSearch: () => ({ data: undefined, isFetching: false, errorMessage: null }),
  useChatReviews: () => ({ data: [] }),
  useSaveChatFile: () => ({ mutate: saveFile, isPending: false }),
}))
vi.mock('@/api/ws-v2', async (original) => ({
  ...(await original<object>()),
  useLiveBranchSync: () => branchSync.current,
  useLiveFileSave: () => liveSave.current,
}))
vi.mock('@blacksmith/common/queries/projects', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useCodebaseEntries: () => ({
    data: { path: '', entries: [], truncated: false },
    isLoading: false,
    errorMessage: null,
  }),
  useCodebaseFile,
}))

const task = { id: 't-1', github_branch: 'feat/t', github_pr_number: null } as unknown as Task
const comments = { teammate: { name: 'Maya', avatarUrl: null }, send: vi.fn(), attach: vi.fn(), attachNotes: vi.fn() }
const FILE = {
  path: 'api/views.py',
  content: 'x = 1\n',
  lines: 2,
  size_bytes: 6,
  encoding: 'utf-8',
  media_type: null,
  sha: 'a'.repeat(64),
}

function show({ canChat = true } = {}) {
  studioActions.update(task.id, { file: FILE.path })
  const view = <CodeView work={ticketBranch(task)} />
  return render(canChat ? <CodeCommentsContext.Provider value={comments}>{view}</CodeCommentsContext.Provider> : view)
}

describe('Editing a file in the studio', () => {
  beforeEach(() => {
    saveFile.mockReset()
    liveSave.current = null
    branchSync.current = { sandbox_id: 'sb-1' }
    useCodebaseFile.mockReturnValue({ data: FILE, isLoading: false, errorMessage: null })
  })

  it('should save the edited file into the machine, naming the version it was opened at', async () => {
    show()

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(saveFile).toHaveBeenCalledWith(
      { path: 'api/views.py', content: 'x = 2\n', opened_sha: FILE.sha, app: null },
      expect.anything(),
    )
  })

  it('should offer only Done before anything is edited, and Discard and Save after', async () => {
    show()

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }))

    expect(screen.queryByRole('textbox', { name: 'Source' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  })

  it('should close the editor with Done when nothing changed', async () => {
    show()

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(screen.queryByRole('textbox', { name: 'Source' })).not.toBeInTheDocument()
  })

  it('should show both versions when the machine moved on, and write mine over the one shown', async () => {
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    const { rerender } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    liveSave.current = {
      action: 'file_saved',
      save_id: 's-1',
      path: 'api/views.py',
      outcome: 'changed',
      theirs_sha: 'b'.repeat(64),
      task_id: 't-1',
    }
    useCodebaseFile.mockReturnValue({
      data: { ...FILE, content: 'x = 3\n', sha: 'b'.repeat(64) },
      isLoading: false,
      errorMessage: null,
    })
    rerender(
      <CodeCommentsContext.Provider value={comments}>
        <CodeView work={ticketBranch(task)} />
      </CodeCommentsContext.Provider>,
    )

    expect(await screen.findByText(/changed on the agent computer while you were editing/)).toBeInTheDocument()
    expect(screen.getByTestId('theirs')).toHaveTextContent('x = 3')
    expect(screen.getByTestId('mine')).toHaveTextContent('x = 2')
    await userEvent.click(screen.getByRole('button', { name: 'Keep mine' }))
    expect(saveFile).toHaveBeenLastCalledWith(
      { path: 'api/views.py', content: 'x = 2\n', opened_sha: 'b'.repeat(64), app: null },
      expect.anything(),
    )
  })

  it("should wait for the machine's copy before offering to keep mine over it", async () => {
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    const { rerender } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    liveSave.current = {
      action: 'file_saved',
      save_id: 's-1',
      path: 'api/views.py',
      outcome: 'changed',
      theirs_sha: 'b'.repeat(64),
      task_id: 't-1',
    }
    rerender(
      <CodeCommentsContext.Provider value={comments}>
        <CodeView work={ticketBranch(task)} />
      </CodeCommentsContext.Provider>,
    )

    expect(await screen.findByText(/changed on the agent computer while you were editing/)).toBeInTheDocument()
    expect(screen.queryByTestId('theirs')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Keep mine' })).toBeDisabled()
  })

  it('should show a copy newer than the one the save named, and write mine over the one shown', async () => {
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    const { rerender } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    liveSave.current = {
      action: 'file_saved',
      save_id: 's-1',
      path: 'api/views.py',
      outcome: 'changed',
      theirs_sha: 'b'.repeat(64),
      task_id: 't-1',
    }
    useCodebaseFile.mockReturnValue({
      data: { ...FILE, content: 'x = 4\n', sha: 'c'.repeat(64) },
      isLoading: false,
      errorMessage: null,
    })
    rerender(
      <CodeCommentsContext.Provider value={comments}>
        <CodeView work={ticketBranch(task)} />
      </CodeCommentsContext.Provider>,
    )

    expect(await screen.findByTestId('theirs')).toHaveTextContent('x = 4')
    await userEvent.click(screen.getByRole('button', { name: 'Keep mine' }))
    expect(saveFile).toHaveBeenLastCalledWith(
      { path: 'api/views.py', content: 'x = 2\n', opened_sha: 'c'.repeat(64), app: null },
      expect.anything(),
    )
  })

  it("should offer to read the machine's copy again while it is slow to come, keeping my edits", async () => {
    const refetch = vi.fn()
    useCodebaseFile.mockReturnValue({ data: FILE, isLoading: false, errorMessage: null, refetch })
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    const { rerender } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    liveSave.current = {
      action: 'file_saved',
      save_id: 's-1',
      path: 'api/views.py',
      outcome: 'changed',
      theirs_sha: 'b'.repeat(64),
      task_id: 't-1',
    }
    rerender(
      <CodeCommentsContext.Provider value={comments}>
        <CodeView work={ticketBranch(task)} />
      </CodeCommentsContext.Provider>,
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Read again' }))

    expect(refetch).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: "Use the agent computer's" })).toBeDisabled()
    expect(screen.getByText(/Your changes are kept/)).toBeInTheDocument()
  })

  it('should go back to editing with my draft kept when the copy read again is the one I opened', async () => {
    useCodebaseFile.mockReturnValue({ data: FILE, isLoading: false, errorMessage: null, refetch: vi.fn() })
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    const { rerender } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    liveSave.current = {
      action: 'file_saved',
      save_id: 's-1',
      path: 'api/views.py',
      outcome: 'changed',
      theirs_sha: 'b'.repeat(64),
      task_id: 't-1',
    }
    rerender(
      <CodeCommentsContext.Provider value={comments}>
        <CodeView work={ticketBranch(task)} />
      </CodeCommentsContext.Provider>,
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Back to editing' }))

    expect(screen.queryByText(/changed on the agent computer while you were editing/)).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Source' })).toHaveValue('x = 2\n')
  })

  it("should drop my edits for the machine's version when I take it", async () => {
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    const { rerender } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    liveSave.current = {
      action: 'file_saved',
      save_id: 's-1',
      path: 'api/views.py',
      outcome: 'changed',
      theirs_sha: 'b'.repeat(64),
      task_id: 't-1',
    }
    useCodebaseFile.mockReturnValue({
      data: { ...FILE, content: 'x = 3\n', sha: 'b'.repeat(64) },
      isLoading: false,
      errorMessage: null,
    })
    rerender(
      <CodeCommentsContext.Provider value={comments}>
        <CodeView work={ticketBranch(task)} />
      </CodeCommentsContext.Provider>,
    )

    await userEvent.click(await screen.findByRole('button', { name: "Use the agent computer's" }))

    expect(screen.queryByTestId('mine')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  })

  it('should stop saving and keep the edits when the machine never answers', async () => {
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    vi.useFakeTimers({ shouldAdvanceTime: true })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Saving…')).toBeInTheDocument()

    await act(() => vi.advanceTimersByTimeAsync(SAVE_ANSWER_MS))
    vi.useRealTimers()

    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Source' })).toHaveValue('x = 2\n')
  })

  it('should keep the editor open after a save, saying Saved, and save the next edit from the saved version', async () => {
    saveFile.mockImplementation((_body, { onSuccess }) => onSuccess({ save_id: 's-1' }))
    const { rerender } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 2\n' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    liveSave.current = {
      action: 'file_saved',
      save_id: 's-1',
      path: 'api/views.py',
      outcome: 'saved',
      sha: 'c'.repeat(64),
      theirs_sha: '',
      task_id: 't-1',
    }
    rerender(
      <CodeCommentsContext.Provider value={comments}>
        <CodeView work={ticketBranch(task)} />
      </CodeCommentsContext.Provider>,
    )

    expect(await screen.findByText('Saved')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Source' })).toHaveValue('x = 2\n')
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Source' }), { target: { value: 'x = 3\n' } })
    saveFile.mockReset()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(saveFile).toHaveBeenCalledWith(
      { path: 'api/views.py', content: 'x = 3\n', opened_sha: 'c'.repeat(64), app: null },
      expect.anything(),
    )
  })

  it('should open the editor on a double-click on the code', async () => {
    show()

    await userEvent.dblClick(document.querySelector('[data-line="1"]') as Element)

    expect(screen.getByRole('textbox', { name: 'Source' })).toBeInTheDocument()
  })

  it('should not let editing start while no machine is running', () => {
    branchSync.current = { sandbox_id: null }
    show()

    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled()
  })

  it('should offer no editing to someone who cannot chat with the teammate', () => {
    show({ canChat: false })

    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
  })
})
