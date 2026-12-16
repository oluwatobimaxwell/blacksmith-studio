import { boundsOfElement } from '../registry/element-geometry'
import { useBoard } from '../store/board-store-context'
import { AGENT_ACCENT } from '@blacksmith/ui-kit'

/** Room round an element's outline when the agent has touched it. */
const ROOM = 6

/** An outline round each element the agent just added or changed, fading after a moment; shown again each time it is
 *  touched again. */
export function AgentMarks() {
  const marks = useBoard((state) => state.marks)
  const board = useBoard((state) => state.board)
  const zoom = useBoard((state) => state.view.zoom)
  return (
    <g pointerEvents="none">
      {Object.entries(marks).map(([id, mark]) => {
        const element = board.elements[id]
        const box = element && element.type !== 'arrow' && boundsOfElement(element, board)
        if (!box) return null
        return (
          <rect
            key={`${id}:${mark.write}`}
            className="agent-mark"
            x={box.x - ROOM}
            y={box.y - ROOM}
            width={box.w + 2 * ROOM}
            height={box.h + 2 * ROOM}
            rx={8}
            fill="none"
            stroke={AGENT_ACCENT}
            strokeWidth={2 / zoom}
          />
        )
      })}
    </g>
  )
}
