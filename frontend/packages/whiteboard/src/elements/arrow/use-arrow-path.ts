import { useMemo } from 'react'
import { useBoard, useBoardApi } from '../../store/board-store-context'
import type { ArrowElement } from './arrow-element'
import { arrowPath } from './arrow-path'

/** The points an arrow runs through, worked out again only when it or an element it joins changes. */
export function useArrowPath(arrow: ArrowElement) {
  const store = useBoardApi()
  const from = useBoard((state) => (arrow.from ? state.board.elements[arrow.from] : undefined))
  const to = useBoard((state) => (arrow.to ? state.board.elements[arrow.to] : undefined))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => arrowPath(arrow, store.getState().board), [arrow, from, to, store])
}
