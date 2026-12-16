import { useEffect, useRef } from 'react'
import { useCanvasSize } from '../hooks/use-canvas-size'
import { ConnectionDots } from '../selection/connection-dots'
import { SelectionLayer } from '../selection/selection-layer'
import { useBoard } from '../store/board-store-context'
import { BoardGrid } from './board-grid'
import { ElementDefs } from './element-defs'
import { ElementLayer } from './element-layer'
import { AgentClaim } from '../agent/agent-claim'
import { AgentCursor } from '../agent/agent-cursor'
import { AgentMarks } from '../agent/agent-marks'
import { AgentMotion } from '../agent/agent-motion'
import { useAgentFollow } from '../hooks/use-agent-follow'
import { useBoardPointer } from '../hooks/use-board-pointer'
import { useBoardWheel } from '../hooks/use-board-wheel'

/** The drawing: the grid, then the elements and the selection in board units under the view's one transform. */
export function BoardCanvas() {
  const surface = useRef<SVGSVGElement>(null)
  const size = useCanvasSize(surface)
  const setScreen = useBoard((state) => state.setScreen)
  useEffect(() => setScreen(size), [size, setScreen])
  const view = useBoard((state) => state.view)
  const tool = useBoard((state) => state.tool)
  const pointer = useBoardPointer(surface)
  useBoardWheel(surface)
  useAgentFollow(size.width, size.height)
  return (
    <svg
      ref={surface}
      width="100%"
      height="100%"
      style={{
        display: 'block',
        touchAction: 'none',
        cursor: tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair',
      }}
      {...pointer}
    >
      <ElementDefs />
      <AgentMotion />
      <BoardGrid view={view} />
      <g transform={`scale(${view.zoom}) translate(${-view.x},${-view.y})`}>
        <AgentClaim />
        <ElementLayer width={size.width} height={size.height} />
        <AgentMarks />
        <SelectionLayer />
        <ConnectionDots />
        <AgentCursor />
      </g>
    </svg>
  )
}
