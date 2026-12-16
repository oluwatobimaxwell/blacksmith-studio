'use client'

import { DiagramBox, DiagramCanvas, DiagramLine, DiagramPacket, useDiagramIds } from '@/components/shared'
import {
  CONTEXT_CHECKS,
  CONTEXT_GATHERED,
  CONTEXT_LOOP,
  CONTEXT_MODEL,
  CONTEXT_SOURCES,
} from '@/data/diagrams/context-flow'
import { CONTEXT_LAYOUT as L } from '@/lib/context-flow-layout'
import { DIAGRAM_BOX, DIAGRAM_HUB_BOX, DIAGRAM_LABEL as LABEL, DIAGRAM_LINE as LINE } from '@/lib/diagram-style'

/** How a ticket's context is put together: the team's shared sources flow into what the agent gathers, through the
 *  model, through the checks, and the docs it writes flow back. Dots of context travel each line; they stand still for
 *  anyone who asks for less motion. */
export function ContextDiagram() {
  const { path, arrow } = useDiagramIds()
  const lines = [
    ...L.sourcePaths.map((d, index) => ({ name: `source-${index}`, d })),
    { name: 'model', d: L.hubToModel },
    { name: 'checks', d: L.modelToChecks },
    ...L.checkPaths.map((d, index) => ({ name: `check-${index}`, d })),
  ]
  return (
    <DiagramCanvas
      label="The codebase, sprint and tickets, logs, connectors and docs flow into the context for one ticket, then through DeepSeek, Claude or OpenAI, then tests, a pull request and a person's review, and the docs are written back for the next ticket."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      <text x={L.source.x} y={L.sourceTops[0]! - 14} {...LABEL}>
        YOUR TEAM’S CONTEXT
      </text>
      <text x={L.hub.x} y={L.hub.y - 14} {...LABEL}>
        FOR THIS TICKET
      </text>
      <text x={L.model.x} y={L.model.y - 14} {...LABEL}>
        THE MODEL
      </text>
      <text x={L.check.x} y={L.checkTops[0]! - 14} {...LABEL}>
        BEFORE IT MERGES
      </text>

      {lines.map((line) => (
        <DiagramLine key={line.name} id={path(line.name)} d={line.d} arrowId={arrow} />
      ))}
      <path
        id={path('loop')}
        d={L.loop}
        stroke={LINE}
        strokeWidth={1.4}
        strokeDasharray="5 6"
        markerEnd={`url(#${arrow})`}
      >
        <animate
          className="diagram-motion"
          attributeName="stroke-dashoffset"
          from="22"
          to="0"
          dur="1.2s"
          repeatCount="indefinite"
        />
      </path>
      <text
        x={(L.check.x + L.source.x + L.source.width) / 2}
        y={L.loopY - 10}
        textAnchor="middle"
        fill="rgba(255,255,255,0.78)"
        fontSize={12.5}
      >
        {CONTEXT_LOOP}
      </text>

      {CONTEXT_SOURCES.map((node, index) => (
        <DiagramBox
          key={node.title}
          node={node}
          x={L.source.x}
          y={L.sourceTops[index]!}
          width={L.source.width}
          height={L.source.height}
        />
      ))}

      <rect x={L.hub.x} y={L.hub.y} width={L.hub.width} height={L.hub.height} rx={14} {...DIAGRAM_HUB_BOX} />
      <text x={L.hub.x + 22} y={L.hub.y + 38} fill="white" fontSize={16} fontWeight={500}>
        Context for this ticket
      </text>
      {CONTEXT_GATHERED.map((line, index) => (
        <g key={line}>
          <circle cx={L.hub.x + 26} cy={L.hub.y + 76 + index * 36} r={3} fill="rgba(168,217,143,0.95)" />
          <text x={L.hub.x + 40} y={L.hub.y + 80 + index * 36} fill="rgba(255,255,255,0.82)" fontSize={13}>
            {line}
          </text>
        </g>
      ))}

      <DiagramBox
        node={CONTEXT_MODEL}
        x={L.model.x}
        y={L.model.y}
        width={L.model.width}
        height={L.model.height}
        isProminent
      />

      {CONTEXT_CHECKS.map((check, index) => (
        <g key={check}>
          <rect
            x={L.check.x}
            y={L.checkTops[index]!}
            width={L.check.width}
            height={L.check.height}
            rx={10}
            {...DIAGRAM_BOX}
          />
          <text
            x={L.check.x + L.check.width / 2}
            y={L.checkTops[index]! + L.check.height / 2 + 5}
            textAnchor="middle"
            fill="white"
            fontSize={14}
            fontWeight={500}
          >
            {check}
          </text>
        </g>
      ))}

      {L.sourcePaths.map((_, index) => (
        <DiagramPacket key={index} pathId={path(`source-${index}`)} seconds={2.6} delay={index * 0.52} />
      ))}
      <DiagramPacket pathId={path('model')} seconds={1.3} delay={0.9} />
      <DiagramPacket pathId={path('checks')} seconds={1.8} delay={1.6} />
      {L.checkPaths.map((_, index) => (
        <DiagramPacket key={index} pathId={path(`check-${index}`)} seconds={1.1} delay={2.4 + index * 0.6} />
      ))}
      <DiagramPacket pathId={path('loop')} seconds={5.2} delay={3} />
    </DiagramCanvas>
  )
}
