'use client'

import { DiagramCanvas, useDiagramIds } from '@/components/shared'
import { BOX_LAYERS } from '@/data/diagrams/box-volume'
import { DIAGRAM_KEY, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { BOX_VOLUME_LAYOUT as L } from '@/lib/box-volume-layout'
import { BoxLayer } from './box-layer'

const CYCLE = 4.5
const DIM = 'rgba(255,255,255,0.5)'

/** The container on top of its volume. The container fades away and comes back, as suspend and resume do; the
 *  volume, and everything on it, never moves. */
export function BoxVolumeDiagram() {
  const { arrow } = useDiagramIds()
  const { container, volume } = BOX_LAYERS
  return (
    <DiagramCanvas
      label="A box has two layers. The container holds running processes and package managers' download caches, and is removed when the box is suspended and made again on resume. The volume underneath holds the checkout and its branches, uncommitted work, installed dependencies and toolchains, and is kept until the box is deleted."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      <text x={L.sideX} y={L.container.y + 30} {...DIAGRAM_LABEL}>
        {container.side}
      </text>
      <text x={L.sideX} y={L.volume.y + 30} {...DIAGRAM_LABEL}>
        {volume.side}
      </text>

      <g className="diagram-still">
        <BoxLayer layer={container} frame={L.container} bullet={DIM} />
      </g>
      <g className="diagram-motion">
        <animate
          attributeName="opacity"
          values="1;1;0.15;0.15;1"
          keyTimes="0;0.35;0.5;0.8;1"
          dur={`${CYCLE}s`}
          repeatCount="indefinite"
        />
        <BoxLayer layer={container} frame={L.container} bullet={DIM} />
      </g>

      <BoxLayer layer={volume} frame={L.volume} bullet={DIAGRAM_KEY} isLasting />
    </DiagramCanvas>
  )
}
