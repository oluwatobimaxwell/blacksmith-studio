'use client'

import { DiagramBox, DiagramCanvas, DiagramLine, DiagramPacket, useDiagramIds } from '@/components/shared'
import { KEY_GATES, KEY_MACHINE } from '@/data/diagrams/key-gates'
import { DIAGRAM_HUB_BOX, DIAGRAM_KEY, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { KEY_GATES_LAYOUT as L } from '@/lib/key-gates-layout'

const TRAVEL = 1.4

/** The agent's machine on the left, holding no key; each way out through a gate in the middle; the services on the
 *  right. White dots leave the machine with no key, and turn gold past the gate that adds it. */
export function KeysDiagram() {
  const { path, arrow } = useDiagramIds()
  const machineX = L.machine.x + L.machine.width / 2
  return (
    <DiagramCanvas
      label="An agent's machine holds no keys. Its requests go out through four gates: the git gate adds a GitHub token and refuses pushes to protected branches, the model gate adds the AI model's key, the studio adds your own token for connectors, and the egress proxy lets through only the hosts on its list, such as package registries."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      <text x={L.machine.x} y={L.labelY} {...DIAGRAM_LABEL}>
        NO KEYS
      </text>
      <text x={L.gate.x} y={L.labelY} {...DIAGRAM_LABEL}>
        THE KEY IS ADDED
      </text>
      <text x={L.service.x} y={L.labelY} {...DIAGRAM_LABEL}>
        WHAT IT REACHES
      </text>

      {L.inPaths.map((d, index) => (
        <DiagramLine key={d} id={path(`in-${index}`)} d={d} arrowId={arrow} />
      ))}
      {L.outPaths.map((d, index) => (
        <DiagramLine key={d} id={path(`out-${index}`)} d={d} arrowId={arrow} />
      ))}

      <rect className="diagram-motion" {...L.machine} rx={16} stroke="white" strokeWidth={1.5} opacity={0}>
        <animate attributeName="opacity" values="0.45;0" dur="2.6s" repeatCount="indefinite" />
        <animate attributeName="stroke-width" values="1.5;14" dur="2.6s" repeatCount="indefinite" />
      </rect>
      <rect {...L.machine} rx={16} {...DIAGRAM_HUB_BOX} />
      <text
        x={machineX}
        y={L.machine.y + L.machine.height / 2 - 40}
        textAnchor="middle"
        fill="white"
        fontSize={15}
        fontWeight={500}
      >
        {KEY_MACHINE.title}
      </text>
      {KEY_MACHINE.lines.map((line, index) => (
        <text
          key={line}
          x={machineX}
          y={L.machine.y + L.machine.height / 2 - 6 + index * 22}
          textAnchor="middle"
          fill="rgba(255,255,255,0.62)"
          fontSize={11.5}
        >
          {line}
        </text>
      ))}

      {KEY_GATES.map(({ gate, service }, index) => (
        <g key={gate.title}>
          <DiagramBox node={gate} x={L.gate.x} y={L.rowTops[index]!} width={L.gate.width} height={L.rowHeight} />
          <DiagramBox
            node={service}
            x={L.service.x}
            y={L.rowTops[index]!}
            width={L.service.width}
            height={L.rowHeight}
          />
        </g>
      ))}

      {KEY_GATES.map(({ gate }, index) => (
        <g key={gate.title}>
          <DiagramPacket pathId={path(`in-${index}`)} seconds={TRAVEL} every={TRAVEL * 2} delay={index * 0.6} />
          <DiagramPacket
            pathId={path(`out-${index}`)}
            seconds={TRAVEL}
            every={TRAVEL * 2}
            delay={index * 0.6 + TRAVEL}
            color={DIAGRAM_KEY}
          />
        </g>
      ))}

      <circle cx={L.gate.x + 4} cy={L.legendY - 4} r={3.6} fill="white" />
      <text x={L.gate.x + 14} y={L.legendY} fill="rgba(255,255,255,0.62)" fontSize={11.5}>
        No key
      </text>
      <circle cx={L.gate.x + 84} cy={L.legendY - 4} r={3.6} fill={DIAGRAM_KEY} />
      <text x={L.gate.x + 94} y={L.legendY} fill="rgba(255,255,255,0.62)" fontSize={11.5}>
        Key added, for this session only
      </text>
    </DiagramCanvas>
  )
}
