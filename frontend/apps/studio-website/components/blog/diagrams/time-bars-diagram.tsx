'use client'

import { DiagramCanvas, useDiagramIds } from '@/components/shared'
import type { TimeBar } from '@/data/diagrams/time-bars'
import { DIAGRAM_KEY, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { timeBarsLayout } from '@/lib/time-bars-layout'

const FILL = 'rgba(255,255,255,0.42)'
const SWEEP = 1.4
const CYCLE = 5

interface Props {
  label: string
  heading: string
  bars: TimeBar[]
}

/** Bars as long as the time each step took, a brighter sweep running along each in turn. The bars stand on their
 *  own; the sweep only draws the eye. */
export function TimeBarsDiagram({ label, heading, bars }: Props) {
  const { arrow } = useDiagramIds()
  const L = timeBarsLayout(bars)
  return (
    <DiagramCanvas label={label} width={L.width} height={L.height} arrowId={arrow}>
      <text x={L.labelX} y={L.labelY} {...DIAGRAM_LABEL}>
        {heading}
      </text>
      {bars.map((bar, index) => {
        const { y, length } = L.rows[index]!
        const fill = bar.isHighlight ? DIAGRAM_KEY : FILL
        return (
          <g key={bar.label}>
            <text x={L.labelX} y={y + L.barHeight / 2 + 4} fill="white" fontSize={13.5}>
              {bar.label}
            </text>
            <rect x={L.barX} y={y} width={L.track} height={L.barHeight} rx={6} fill="rgba(255,255,255,0.06)" />
            <rect x={L.barX} y={y} width={length} height={L.barHeight} rx={6} fill={fill} />
            <rect
              className="diagram-motion"
              x={L.barX}
              y={y}
              width={0}
              height={L.barHeight}
              rx={6}
              fill="white"
              opacity={0.18}
            >
              <animate
                attributeName="width"
                values={`0;${length};${length}`}
                keyTimes={`0;${SWEEP / CYCLE};1`}
                dur={`${CYCLE}s`}
                begin={`${index * 0.35}s`}
                repeatCount="indefinite"
              />
            </rect>
            <text x={L.barX + length + 10} y={y + L.barHeight / 2 + 4} fill="rgba(255,255,255,0.78)" fontSize={12.5}>
              {bar.shown}
            </text>
          </g>
        )
      })}
    </DiagramCanvas>
  )
}
