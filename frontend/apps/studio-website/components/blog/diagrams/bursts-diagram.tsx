'use client'

import { DiagramCanvas, useDiagramIds } from '@/components/shared'
import { BURST_LANES, BURST_LEGEND } from '@/data/diagrams/bursts'
import { DIAGRAM_KEY, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { BURSTS_LAYOUT as L } from '@/lib/bursts-layout'

const COLOURS = { work: 'rgba(255,255,255,0.85)', cold: DIAGRAM_KEY, idle: 'rgba(255,255,255,0.16)' }
const PLAY = 8

/** One ticket's day in three lanes: kept running, the box holds the machine all day; thrown away, every stretch of
 *  work starts with the downloads again; suspended, the gaps cost nothing and work resumes at once. A line sweeps the
 *  day from left to right. */
export function BurstsDiagram() {
  const { arrow } = useDiagramIds()
  const [keep, discard, suspend] = L.laneTops
  return (
    <DiagramCanvas
      label="An agent works on a ticket in three stretches over a day, with long gaps between them. Kept running, its box holds CPU and memory through every gap. Thrown away when idle, it downloads everything again before each stretch. Suspended, the gaps cost nothing and each stretch starts within a second."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      {L.work.map((stretch) => (
        <text key={stretch.label} x={stretch.x} y={L.burstLabelY} {...DIAGRAM_LABEL}>
          {stretch.label.toUpperCase()}
        </text>
      ))}

      {BURST_LANES.map((lane, index) => (
        <text
          key={lane}
          x={L.labelX}
          y={L.laneTops[index]! + L.laneHeight / 2 + 5}
          fill="white"
          fontSize={14}
          fontWeight={500}
        >
          {lane}
        </text>
      ))}

      <rect x={L.day.x} y={keep} width={L.day.width} height={L.laneHeight} rx={6} fill={COLOURS.idle} />
      {[discard, suspend].map((top) => (
        <rect
          key={top}
          x={L.day.x}
          y={top}
          width={L.day.width}
          height={L.laneHeight}
          rx={6}
          stroke="rgba(255,255,255,0.14)"
          strokeDasharray="3 5"
        />
      ))}
      {L.cold.map((block) => (
        <rect
          key={block.x}
          x={block.x}
          y={discard}
          width={block.width}
          height={L.laneHeight}
          rx={4}
          fill={COLOURS.cold}
        />
      ))}
      {L.resume.map((tick) => (
        <rect
          key={tick.x}
          x={tick.x}
          y={suspend}
          width={tick.width}
          height={L.laneHeight}
          rx={1.5}
          fill={COLOURS.cold}
        />
      ))}
      {L.laneTops.map((top) =>
        L.work.map((stretch) => (
          <rect
            key={`${top}-${stretch.x}`}
            x={stretch.x}
            y={top}
            width={stretch.width}
            height={L.laneHeight}
            rx={4}
            fill={COLOURS.work}
          />
        )),
      )}

      <line
        className="diagram-motion"
        x1={L.day.x}
        x2={L.day.x}
        y1={L.laneTops[0]! - 8}
        y2={suspend! + L.laneHeight + 8}
        stroke="white"
        strokeWidth={1.2}
        opacity={0.7}
      >
        <animate
          attributeName="x1"
          values={`${L.day.x};${L.day.x + L.day.width}`}
          dur={`${PLAY}s`}
          repeatCount="indefinite"
        />
        <animate
          attributeName="x2"
          values={`${L.day.x};${L.day.x + L.day.width}`}
          dur={`${PLAY}s`}
          repeatCount="indefinite"
        />
      </line>

      {BURST_LEGEND.map((entry, index) => {
        const x = L.day.x + index * 210
        return (
          <g key={entry.key}>
            <rect x={x} y={L.legendY - 10} width={12} height={12} rx={3} fill={COLOURS[entry.key]} />
            <text x={x + 20} y={L.legendY} fill="rgba(255,255,255,0.7)" fontSize={11.5}>
              {entry.label}
            </text>
          </g>
        )
      })}
    </DiagramCanvas>
  )
}
