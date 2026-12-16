import { definitionOf } from '../registry/element-registry'
import { useBoard } from '../store/board-store-context'
import { HANDLES, handlePoint } from './handles'
import { SELECTION_ACCENT as ACCENT } from './selection-accent'
import { selectionBox } from './selection-box'

/** The outline round what is selected, with handles when one resizable element is, or in its place the element's own
 *  handles (an arrow's ends), and the box being dragged out. */
export function SelectionLayer() {
  const board = useBoard((state) => state.board)
  const selection = useBoard((state) => state.selection)
  const marquee = useBoard((state) => state.marquee)
  const zoom = useBoard((state) => state.view.zoom)
  const editing = useBoard((state) => state.editing)
  const box = selectionBox(board, selection)
  const only = selection.length === 1 ? board.elements[selection[0]!] : undefined
  const definition = only && definitionOf(only.type)
  const own = only && !only.locked && !editing ? definition?.handles?.of(only, board) : undefined
  const resizable = !!only && !only.locked && !!definition?.resize && !own
  const line = 1.5 / zoom
  const size = 8 / zoom
  return (
    <g pointerEvents="none">
      {own?.map((handle) => (
        <circle
          key={handle.id}
          cx={handle.at.x}
          cy={handle.at.y}
          r={size / 2}
          fill="var(--chakra-colors-white)"
          stroke={ACCENT}
          strokeWidth={line}
        />
      ))}
      {box && !editing && !own && (
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke={ACCENT} strokeWidth={line} />
      )}
      {box &&
        resizable &&
        !editing &&
        HANDLES.map((handle) => {
          const at = handlePoint(box, handle)
          return (
            <rect
              key={handle}
              x={at.x - size / 2}
              y={at.y - size / 2}
              width={size}
              height={size}
              rx={2 / zoom}
              fill="var(--chakra-colors-white)"
              stroke={ACCENT}
              strokeWidth={line}
            />
          )
        })}
      {marquee && (
        <rect
          x={marquee.x}
          y={marquee.y}
          width={marquee.w}
          height={marquee.h}
          fill={ACCENT}
          fillOpacity={0.08}
          stroke={ACCENT}
          strokeWidth={line}
        />
      )}
    </g>
  )
}
