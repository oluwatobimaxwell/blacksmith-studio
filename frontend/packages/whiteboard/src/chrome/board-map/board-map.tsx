import { HAIRLINE, PAGE_INK, mixed } from '../../elements/shared/board-colours'
import { SELECTION_ACCENT } from '../../selection/selection-accent'
import { useBoardMap } from './hooks/use-board-map'
import { MAP_SIZE } from './utils/map-frame'

const BLOCK = mixed(PAGE_INK, 22, 'transparent')

/** The whole board drawn small, the part in view outlined; press or drag on it to look somewhere else. */
export function BoardMap() {
  const map = useBoardMap()
  return (
    <svg
      role="img"
      aria-label="Board map"
      width={MAP_SIZE.width}
      height={MAP_SIZE.height}
      style={{ display: 'block', cursor: 'pointer', touchAction: 'none' }}
      onPointerDown={map.onPointerDown}
      onPointerMove={map.onPointerMove}
      onPointerUp={map.onPointerUp}
    >
      {map.blocks.map(({ id, box, outline }) => (
        <rect
          key={id}
          x={box.x}
          y={box.y}
          width={Math.max(box.w, 1)}
          height={Math.max(box.h, 1)}
          rx={1.5}
          fill={outline ? 'none' : BLOCK}
          stroke={outline ? HAIRLINE : 'none'}
        />
      ))}
      <rect
        x={map.shown.x}
        y={map.shown.y}
        width={map.shown.w}
        height={map.shown.h}
        rx={2}
        fill={mixed(SELECTION_ACCENT, 10, 'transparent')}
        stroke={SELECTION_ACCENT}
        strokeWidth={1.5}
      />
    </svg>
  )
}
