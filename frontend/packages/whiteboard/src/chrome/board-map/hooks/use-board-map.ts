import { useMemo, useState, type PointerEvent } from 'react'
import { boardArea, centredOn } from '../../../canvas/view-moves'
import { shownArea } from '../../../canvas/viewport'
import { useBoard, useBoardApi } from '../../../store/board-store-context'
import { boardPointAt } from '../utils/board-point-at'
import { mapFrame, onMap, type MapFrame } from '../utils/map-frame'
import { mapBlocks } from '../utils/map-blocks'

/** The board map: everything on the board and the part in view, drawn small; pressing or dragging on it moves the view
 *  there. While a drag lasts the map holds still, so the view moving does not shift it under the pointer. */
export function useBoardMap() {
  const store = useBoardApi()
  const board = useBoard((state) => state.board)
  const view = useBoard((state) => state.view)
  const screen = useBoard((state) => state.screen)
  const [held, setHeld] = useState<MapFrame | null>(null)
  const blocks = useMemo(() => mapBlocks(board), [board])
  const content = useMemo(() => boardArea(board), [board])
  const shown = shownArea(view, screen.width, screen.height)
  const frame = held ?? mapFrame(content, shown)

  const moveTo = (event: PointerEvent<SVGSVGElement>, on: MapFrame) => {
    const state = store.getState()
    state.setView(centredOn(state.view, state.screen, boardPointAt(event, on)))
  }

  return {
    blocks: blocks.map((block) => ({ ...block, box: onMap(frame, block.box) })),
    shown: onMap(frame, shown),
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      setHeld(frame)
      moveTo(event, frame)
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (held) moveTo(event, held)
    },
    onPointerUp: () => setHeld(null),
  }
}
