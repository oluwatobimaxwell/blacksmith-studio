import { useCallback } from 'react'
import { useStateParams } from '@blacksmith/common/hooks'
import { oneOf } from '../utils/one-of'
import type { BoardView } from './use-board-view'

const BOARD_VIEWS: BoardView[] = ['kanban', 'table']

const DEFAULTS = { layout: 'kanban' } as const

/** How a sprint's or the backlog's tasks are laid out, the board or the list, kept in the address as `?layout=`; the
 *  board, the default, is dropped from it. */
export function useBoardLayout() {
  const [params, setParams] = useStateParams(DEFAULTS)
  const setLayout = useCallback((next: BoardView) => setParams({ layout: next }), [setParams])
  return { layout: oneOf(BOARD_VIEWS, params.layout, DEFAULTS.layout), setLayout }
}
