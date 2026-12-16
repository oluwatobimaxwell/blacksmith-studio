'use client'

import { DiagramBox, DiagramCanvas, DiagramLine, DiagramPacket, useDiagramIds } from '@/components/shared'
import { SYSTEM_FOUNDATION, SYSTEM_FOUNDATION_LABEL, SYSTEM_LOOP, SYSTEM_PHASES } from '@/data/diagrams/system-map'
import { DIAGRAM_GROUP, DIAGRAM_LABEL, DIAGRAM_LINE } from '@/lib/diagram-style'
import { SYSTEM_MAP_LAYOUT as L } from '@/lib/system-map-layout'

/** How long the work takes to cross from one stage to the next, and to go back round to planning. */
const HOP = 0.7
const CYCLE = HOP * (L.stagePaths.length + 2)

/** The studio from planning to production: five stages left to right, each with what happens in it and who
 *  does it, security findings looping back into the next sprint, and what every stage runs on at the foot. */
export function SystemMapDiagram() {
  const { path, arrow } = useDiagramIds()
  return (
    <DiagramCanvas
      label="Blacksmith Studio from planning to production. Plan: the agent writes the sprint and its tickets with you, and the board shows who is on what. Build: the agent works in chats, each with its own branch and machine, and makes quick changes without a ticket. Quality: the reviewer reads the code, the agent writes test cases, and the branch is previewed on its own environment. Ship: the pull request opens in your GitHub, a person merges it, and it deploys to your own servers. Secure: the security center scans code, packages and secrets, the agent fixes what it finds, and the overview shows what needs you today. Findings become tickets for the next sprint. It all runs on one shared context, an AI model of your choice, your GitHub, your servers and your connectors."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      {L.stagePaths.map((d, index) => (
        <DiagramLine key={d} id={path(`stage-${index}`)} d={d} arrowId={arrow} />
      ))}
      <path
        id={path('loop')}
        d={L.loop}
        stroke={DIAGRAM_LINE}
        strokeWidth={1.4}
        strokeDasharray="5 6"
        markerEnd={`url(#${arrow})`}
      />
      <text x={L.loopLabel.x} y={L.loopLabel.y} textAnchor="middle" fill="rgba(255,255,255,0.78)" fontSize={12.5}>
        {SYSTEM_LOOP}
      </text>

      {SYSTEM_PHASES.map((phase, column) => {
        const left = L.columnLefts[column]!
        return (
          <g key={phase.title}>
            <rect x={left} y={L.column.y} width={L.column.width} height={L.column.height} rx={14} {...DIAGRAM_GROUP} />
            <text x={left + 14} y={L.column.y + 25} fill="white" fontSize={12.5} fontWeight={600} letterSpacing="0.1em">
              {`${column + 1}  ${phase.title}`}
            </text>
            {phase.items.map((item, row) => (
              <DiagramBox
                key={item.title}
                node={item}
                x={left + L.item.x}
                y={L.itemTops[row]!}
                width={L.item.width}
                height={L.item.height}
              />
            ))}
          </g>
        )
      })}

      <text x={L.columnLefts[0]} y={L.foundationLabelY} {...DIAGRAM_LABEL}>
        {SYSTEM_FOUNDATION_LABEL}
      </text>
      {SYSTEM_FOUNDATION.map((node, index) => (
        <DiagramBox
          key={node.title}
          node={node}
          x={L.columnLefts[index]!}
          y={L.foundation.y}
          width={L.column.width}
          height={L.foundation.height}
        />
      ))}

      {L.stagePaths.map((_, index) => (
        <DiagramPacket key={index} pathId={path(`stage-${index}`)} seconds={HOP} every={CYCLE} delay={index * HOP} />
      ))}
      <DiagramPacket pathId={path('loop')} seconds={HOP * 2} every={CYCLE} delay={L.stagePaths.length * HOP} />
    </DiagramCanvas>
  )
}
