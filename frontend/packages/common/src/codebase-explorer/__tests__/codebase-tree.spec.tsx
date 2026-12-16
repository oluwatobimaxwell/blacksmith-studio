/**
 * The tree, and the promise that makes it affordable.
 *
 * A folder fetches its own contents the first time somebody opens it,
 * so one request costs one click. The alternative — walking the whole
 * repository up front — is one request proportional to a checkout
 * with a `node_modules` in it.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import type { TaskPrFile } from '@blacksmith/api'
import { CodebaseTree } from '../components/codebase-tree'

const useCodebaseEntries = vi.hoisted(() => vi.fn())
vi.mock('../../queries/projects', () => ({ useCodebaseEntries }))

const FOLDERS: Record<string, { name: string; type: 'dir' | 'file' }[]> = {
  '': [
    { name: 'backend', type: 'dir' },
    { name: 'README.md', type: 'file' },
  ],
  backend: [{ name: 'manage.py', type: 'file' }],
}

function serve() {
  const asked: string[] = []
  useCodebaseEntries.mockImplementation((_source: unknown, path: string) => {
    asked.push(path)
    return {
      data: { path, entries: FOLDERS[path] ?? [], truncated: false },
      isLoading: false,
      errorMessage: null,
    }
  })
  return asked
}

function tree(over: { activePath?: string | null; changes?: ReadonlyMap<string, TaskPrFile> } = {}) {
  const onOpenFile = vi.fn()
  render(
    <CodebaseTree
      source={{ projectId: 'p-1' }}
      activePath={over.activePath ?? null}
      onOpenFile={onOpenFile}
      changes={over.changes}
    />,
  )
  return onOpenFile
}

describe('CodebaseTree', () => {
  it('should not ask for a folder nobody has opened', () => {
    const asked = serve()
    tree()

    expect(screen.getByText('backend')).toBeInTheDocument()
    expect(asked).toEqual([''])
  })

  it('should ask for a folder when it is opened, once', async () => {
    const asked = serve()
    const user = userEvent.setup()
    tree()

    await user.click(screen.getByText('backend'))

    await waitFor(() => expect(screen.getByText('manage.py')).toBeInTheDocument())
    expect(asked.filter((p) => p === 'backend')).toHaveLength(1)
  })

  it('should hand back the full path of the file they picked', async () => {
    serve()
    const user = userEvent.setup()
    const onOpenFile = tree()

    await user.click(screen.getByText('backend'))
    await user.click(await screen.findByText('manage.py'))

    expect(onOpenFile).toHaveBeenCalledWith('backend/manage.py')
  })

  it('should arrive already open around the file in the URL', async () => {
    // A link into a nested file has to land on it, not on a closed
    // tree with the file somewhere inside.
    serve()
    tree({ activePath: 'backend/manage.py' })

    expect(await screen.findByText('manage.py')).toBeInTheDocument()
  })

  it('should show what changed in a file, and the totals of a folder', async () => {
    serve()
    const change = {
      path: 'backend/manage.py',
      status: 'modified',
      additions: 4,
      deletions: 2,
      patch: '',
    } as TaskPrFile
    tree({ activePath: 'backend/manage.py', changes: new Map([[change.path, change]]) })

    expect(await screen.findAllByText('+4')).toHaveLength(2)
    expect(screen.getAllByText('−2')).toHaveLength(2)
  })
})
