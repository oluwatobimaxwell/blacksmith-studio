import { useCallback, useRef } from 'react'
import { useStateParams } from '@/shared/hooks'

export type Direction = 'in' | 'out' | 'none'

export interface MapState {
  /** The folder being looked at. Empty string is the repository root. */
  path: string
  /** The file or folder picked out of it, if any. */
  selected: string | null
  /** Which way the last move went, so the view can animate with it.
   *  Motion that disagrees with the direction of travel says the wrong
   *  thing about where you just went. */
  direction: Direction
  /** Bumps on every move, including a move back somewhere already
   *  visited, so returning to a folder replays its entrance rather
   *  than sitting still. */
  step: number
  enter: (path: string) => void
  goTo: (path: string) => void
  up: () => void
  select: (path: string | null) => void
  canGoUp: boolean
}

/** Where in the repository the map is standing, and what is picked.
 *  Named apart from the reader's own `path`, which is a different
 *  question about a different pane. */
const FOLDER = 'folder'
const FOCUS = 'focus'

/**
 * The map's whole position, held in the URL.
 *
 * Which folder you are in and what you have picked out of it are the
 * two things somebody would want to send to a colleague or come back
 * to tomorrow, and in component state they were neither: a reload put
 * you back at the root, and the address bar described a page rather
 * than a position in it.
 *
 * History is replaced rather than pushed, which `useStateParams` does
 * for everyone and which the file reader beside this already does for
 * `?path`. So the back button still leaves the page rather than
 * walking back up the tree — the trail along the top is the way out of
 * a folder, and filling the back stack with every folder glanced at on
 * the way would make leaving the page take a dozen presses.
 *
 * Both keys are written together rather than through two hooks.
 * Entering a folder also drops the selection, and as two sequential
 * writes in one tick those would each read the render-time snapshot
 * and the second would undo the first — the exact race
 * `useStateParams` exists to close.
 *
 * Hover stays out of it. It changes on every pointer move and means
 * nothing once the pointer has gone; a URL that rewrote itself as the
 * mouse crossed the screen would be a history nobody could use.
 */
export function useMapState(): MapState {
  const [params, setParams] = useStateParams({ [FOLDER]: '', [FOCUS]: '' })
  const direction = useRef<Direction>('none')
  const step = useRef(0)

  const path = params[FOLDER]
  const selected = params[FOCUS] || null

  const move = useCallback(
    (next: string, way: Direction) => {
      direction.current = way
      step.current += 1
      // The selection belongs to the folder it was made in, so
      // changing folder drops it. One write, not two.
      setParams({ [FOLDER]: next, [FOCUS]: undefined })
    },
    [setParams],
  )

  return {
    path,
    selected,
    direction: direction.current,
    step: step.current,
    canGoUp: path !== '',
    enter: useCallback((next: string) => move(next, 'in'), [move]),
    goTo: useCallback(
      (next: string) => {
        // A crumb is a step back out, unless it somehow points deeper
        // than where you already stand.
        move(next, next.length < path.length ? 'out' : 'in')
      },
      [move, path],
    ),
    up: useCallback(() => {
      const parts = path.split('/').filter(Boolean)
      parts.pop()
      move(parts.join('/'), 'out')
    }, [move, path]),
    select: useCallback((next: string | null) => setParams({ [FOCUS]: next ?? undefined }), [setParams]),
  }
}

/** The path split into the steps that lead to it, root first, for a
 *  trail somebody can click back along. */
export function crumbsFor(path: string): { name: string; path: string }[] {
  if (!path) return []
  const parts = path.split('/')
  return parts.map((name, index) => ({
    name,
    path: parts.slice(0, index + 1).join('/'),
  }))
}
