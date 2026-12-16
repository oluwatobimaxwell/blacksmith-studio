import type { Viewport } from './viewport'

/** Board units between the grid's dots. */
const STEP = 24

/** A faint grid of dots that pans and zooms with the board, in the kit's border colour; dots grow a little with the
 *  zoom so they stay visible without crowding. */
export function BoardGrid({ view }: { view: Viewport }) {
  const step = STEP * view.zoom
  const dot = Math.min(1.4, Math.max(0.8, view.zoom))
  return (
    <>
      <defs>
        <pattern
          id="board-grid"
          width={step}
          height={step}
          patternUnits="userSpaceOnUse"
          x={(-view.x * view.zoom) % step}
          y={(-view.y * view.zoom) % step}
        >
          <circle cx={step / 2} cy={step / 2} r={dot} fill="var(--chakra-colors-border)" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#board-grid)" />
    </>
  )
}
