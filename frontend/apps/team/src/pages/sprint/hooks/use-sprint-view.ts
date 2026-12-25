import { useCallback } from 'react'
import { useStateParams } from '@blacksmith/common/hooks'
import { oneOf } from '../utils/one-of'
import { BOARD_LAYOUTS } from '../utils/board-layouts'
import { useBoardLayout } from './use-board-layout'

/** The sprint page's two tabs: its tasks, and its dashboard. */
export type SprintViewMode = 'tasks' | 'dashboard'

const SPRINT_VIEWS: SprintViewMode[] = ['tasks', 'dashboard']

const DEFAULTS = { view: 'tasks' } as const

/**
 * Which tab of the sprint is showing, kept in the address as `?view=`, and how its tasks are laid out. A link opens what
 * it names and a reload stays on it; the defaults, the tasks on the board, are dropped from it.
 */
export function useSprintView() {
  const [params, setParams] = useStateParams(DEFAULTS)
  const setView = useCallback(
    (next: string) => setParams({ view: oneOf(SPRINT_VIEWS, next, DEFAULTS.view) }),
    [setParams],
  )
  return {
    view: oneOf(SPRINT_VIEWS, params.view, DEFAULTS.view),
    setView,
    ...useBoardLayout({ layouts: BOARD_LAYOUTS }),
  }
}
