/**
 * Walking into a repository.
 *
 * The view is one folder at a time: itself in the middle, what it
 * holds around it, and a trail back out along the top. So what is
 * worth asserting is the walk — that a folder is a door, that a file
 * is not, and that the panel says what you are pointing at — rather
 * than anything about where a mark landed.
 *
 * React Flow needs a measured container, which jsdom does not give it,
 * so the nodes are not rendered here. The level derivation and the
 * panel are, and they are where the meaning lives.
 */
import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useLocation } from 'react-router-dom'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { useCodebaseTree } from '../hooks/use-codebase-tree'
import { useMapState } from '../hooks/use-map-state'
import { MapCrumbs } from '../components/codebase-map/map-crumbs'
import { MapDetail } from '../components/codebase-map/map-detail'

const GRAPH = {
  status: 'ready' as const,
  nodes: [
    { path: 'backend/models.py', group: 'backend', language: 'python', imported_by: 4, imports: 0 },
    { path: 'backend/views.py', group: 'backend', language: 'python', imported_by: 0, imports: 1 },
    { path: 'frontend/app.tsx', group: 'frontend', language: 'typescript', imported_by: 0, imports: 1 },
    { path: 'frontend/util.ts', group: 'frontend', language: 'typescript', imported_by: 1, imports: 0 },
    { path: 'readme.ts', group: '', language: 'typescript', imported_by: 0, imports: 0 },
  ],
  edges: [
    { source: 'backend/views.py', target: 'backend/models.py' },
    { source: 'frontend/app.tsx', target: 'frontend/util.ts' },
    { source: 'frontend/app.tsx', target: 'backend/models.py' },
  ],
  files_scanned: 5,
  truncated: false,
  unresolved: 2,
  built_at: '2026-09-15T10:00:00+00:00',
  revision: 'a'.repeat(40),
}

function levelAt(path: string) {
  return renderHook(() => useCodebaseTree(GRAPH as never, path)).result.current
}

describe('walking the tree', () => {
  it('should open at the root with the top-level folders', () => {
    const level = levelAt('')

    expect(level.entries.map((entry) => entry.name)).toEqual(['backend', 'frontend', 'readme.ts'])
  })

  it('should put folders before files', () => {
    /** A folder is somewhere to go and a file is something to read.
     *  The things you can go into come first. */
    const level = levelAt('')

    expect(level.entries[0]!.kind).toBe('folder')
    expect(level.entries.at(-1)!.kind).toBe('file')
  })

  it('should count every file beneath a folder, not just its own', () => {
    const level = levelAt('')

    expect(level.entries.find((entry) => entry.name === 'backend')!.fileCount).toBe(2)
  })

  it('should roll imports up to the level being looked at', () => {
    /** One file importing another across a folder boundary is, at this
     *  altitude, one folder leaning on another. */
    const level = levelAt('')
    const link = level.links.find((candidate) => candidate.source === 'frontend')

    expect(link).toMatchObject({ target: 'backend', weight: 1 })
  })

  it('should not draw a folder against itself', () => {
    /** Two files in `backend` importing each other says nothing about
     *  `backend` from outside it. */
    const level = levelAt('')

    expect(level.links.some((link) => link.source === link.target)).toBe(false)
  })

  it('should show a folder its own contents once inside it', () => {
    const level = levelAt('backend')

    expect(level.entries.map((entry) => entry.name)).toEqual(['models.py', 'views.py'])
  })

  it('should count what crosses the boundary of the folder you are in', () => {
    /** `frontend/app.tsx` imports `backend/models.py`, so one import
     *  reaches in and none reach out. */
    const level = levelAt('backend')

    expect(level.incoming).toBe(1)
    expect(level.outgoing).toBe(0)
  })
})

describe("the map's position in the url", () => {
  /** Where you are and what you picked are the two things somebody
   *  would send to a colleague or come back to tomorrow, and the back
   *  button should step up the tree rather than off the page. */

  function at(entries: string[]) {
    const seen: ReturnType<typeof useMapState>[] = []
    function Probe() {
      seen.push(useMapState())
      return null
    }
    render(<Probe />, { routerEntries: entries })
    return { last: () => seen[seen.length - 1]! }
  }

  it('should start at the repository root with nothing picked', () => {
    const { last } = at(['/codebase'])

    expect(last().path).toBe('')
    expect(last().selected).toBeNull()
    expect(last().canGoUp).toBe(false)
  })

  it('should read the folder it was opened at out of the url', () => {
    const { last } = at(['/codebase?folder=backend'])

    expect(last().path).toBe('backend')
    expect(last().canGoUp).toBe(true)
  })

  it('should read the picked file out of the url', () => {
    const { last } = at(['/codebase?folder=backend&focus=backend/models.py'])

    expect(last().selected).toBe('backend/models.py')
  })

  it('should put the folder in the url when one is entered', async () => {
    const { last } = at(['/codebase'])

    await act(async () => last().enter('backend'))

    expect(last().path).toBe('backend')
  })

  it('should drop the selection on the way into a folder', async () => {
    /** A pick belongs to the folder it was made in. Both keys move in
     *  one write, or the second would read a stale snapshot and undo
     *  the first. */
    const { last } = at(['/codebase?focus=readme.ts'])

    await act(async () => last().enter('backend'))

    expect(last().path).toBe('backend')
    expect(last().selected).toBeNull()
  })

  it('should step up one folder at a time', async () => {
    const { last } = at(['/codebase?folder=backend/apps/challenges'])

    await act(async () => last().up())

    expect(last().path).toBe('backend/apps')
  })

  it('should leave the rest of the query string alone', async () => {
    /** The map shares the address bar with the pane toggle and the
     *  reader's own file. Moving around the map must not sweep those
     *  away, which is what a second param write in the same tick does:
     *  it computes from the params as they were before the first and
     *  puts the old ones back. */
    function Probe({ onReady }: { onReady: (s: ReturnType<typeof useMapState>) => void }) {
      const state = useMapState()
      const search = useLocation().search
      onReady(state)
      return <span data-testid="search">{search}</span>
    }
    let state: ReturnType<typeof useMapState> | undefined
    render(
      <Probe
        onReady={(s) => {
          state = s
        }}
      />,
      {
        routerEntries: ['/codebase?view=map&path=readme.md'],
      },
    )

    await act(async () => state!.enter('backend'))

    const search = screen.getByTestId('search').textContent ?? ''
    expect(search).toContain('view=map')
    expect(search).toContain('path=readme.md')
    expect(search).toContain('folder=backend')
  })

  it('should keep the folder when only the selection changes', async () => {
    const { last } = at(['/codebase?folder=backend'])

    await act(async () => last().select('backend/models.py'))

    expect(last().path).toBe('backend')
    expect(last().selected).toBe('backend/models.py')
  })
})

describe('the trail back', () => {
  it('should offer a step back for every folder entered', async () => {
    const onGoTo = vi.fn()
    render(<MapCrumbs path="backend/apps/challenges" onGoTo={onGoTo} />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /repository/i }))

    expect(onGoTo).toHaveBeenCalledWith('')
  })

  it('should not offer the folder you are already in as a step', () => {
    render(<MapCrumbs path="backend/apps" onGoTo={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'apps' })).toBeDisabled()
  })
})

describe('reading a file in the panel', () => {
  /** The panel holds a paragraph of summary one moment and a file of
   *  source the next. Which it shows, and what a stray pointer can do
   *  to it while you are reading, is the whole of this. */

  function panelFor(selected: string | null, hovered: string | null) {
    const level = levelAt('backend')
    const entry = selected ? level.entries.find((candidate) => candidate.path === selected) : undefined
    const isReading = entry?.kind === 'file'
    return { isReading, shows: isReading ? selected : (hovered ?? selected) }
  }

  it('should show the file once one is chosen', () => {
    expect(panelFor('backend/models.py', null).isReading).toBe(true)
  })

  it('should not hand the panel to whatever the pointer passes over', () => {
    /** Reading must survive the pointer wandering across the map on
     *  its way somewhere else. */
    expect(panelFor('backend/models.py', 'backend/views.py').shows).toBe('backend/models.py')
  })

  it('should still preview on hover while nothing is open', () => {
    expect(panelFor(null, 'backend/views.py').shows).toBe('backend/views.py')
  })

  it('should keep previewing when a folder is what is chosen', () => {
    /** A folder does not open in the reader, so there is nothing to
     *  interrupt. */
    expect(panelFor('backend', 'backend/views.py').isReading).toBe(false)
  })
})

describe('the panel', () => {
  function panel(path: string | null, at = '') {
    const onEnter = vi.fn()
    const onOpenFile = vi.fn()
    render(
      <MapDetail path={path} level={levelAt(at)} graph={GRAPH as never} onEnter={onEnter} onOpenFile={onOpenFile} />,
    )
    return { onEnter, onOpenFile }
  }

  it('should describe the folder you are in when nothing is picked', () => {
    /** Never blank: the first thing anybody reads is what this folder
     *  is. */
    panel(null)

    expect(screen.getByText('This repository')).toBeInTheDocument()
    expect(screen.getByText('in total')).toBeInTheDocument()
  })

  it('should offer a way into a folder you are pointing at', async () => {
    const { onEnter } = panel('backend')
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /open this folder/i }))

    expect(onEnter).toHaveBeenCalledWith('backend')
  })

  it('should say what a file imports and what imports it', () => {
    panel('backend/models.py', 'backend')

    expect(screen.getByText('Imported by')).toBeInTheDocument()
    expect(screen.getByText('import this')).toBeInTheDocument()
  })

  it('should say plainly when nothing imports a file', () => {
    /** An entry point and a dead file look identical on the ring. */
    panel('backend/views.py', 'backend')

    expect(screen.getByText(/it is an entry point, or it is unused/i)).toBeInTheDocument()
  })

  it('should open a file named in the relations', async () => {
    const { onOpenFile } = panel('backend/models.py', 'backend')
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Read backend/views.py' }))

    expect(onOpenFile).toHaveBeenCalledWith('backend/views.py')
  })
})
