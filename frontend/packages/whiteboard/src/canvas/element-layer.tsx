import { useMemo } from 'react'
import { useBoard } from '../store/board-store-context'
import { ElementItem } from './element-item'
import { shownIds } from './shown-ids'
import { shownArea } from './viewport'

interface Props {
  width: number
  height: number
}

/** The elements in view, back to front, in board units: the layer the view's transform moves. */
export function ElementLayer({ width, height }: Props) {
  const board = useBoard((state) => state.board)
  const view = useBoard((state) => state.view)
  const ids = useMemo(() => shownIds(board, shownArea(view, width, height)), [board, view, width, height])
  return (
    <>
      {ids.map((id) => (
        <ElementItem key={id} id={id} />
      ))}
    </>
  )
}
