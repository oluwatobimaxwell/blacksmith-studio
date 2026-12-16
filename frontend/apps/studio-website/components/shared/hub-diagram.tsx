'use client'

import { StudioMark } from '@ui-kit/atoms'
import { HUB_CENTRE, HUB_INPUTS, HUB_OUTPUTS } from '@/data/diagrams/hub'
import { DIAGRAM_HUB_BOX, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { HUB_LAYOUT as L } from '@/lib/hub-layout'
import { DiagramBox } from './diagram-box'
import { DiagramCanvas } from './diagram-canvas'
import { DiagramLine } from './diagram-line'
import { DiagramPacket } from './diagram-packet'
import { useDiagramIds } from './hooks/use-diagram-ids'

const LOGO = 40

/** What a team brings on the left, Blacksmith Studio in the middle, and what it makes on the right. Dots travel in from
 *  each thing brought and out to each thing made, and a ring pulses round the studio; all still for anyone who asks for
 *  less motion. */
export function HubDiagram() {
  const { path, arrow } = useDiagramIds()
  const centreX = L.hub.x + L.hub.width / 2
  return (
    <DiagramCanvas
      label="GitHub, an AI key for DeepSeek, Claude or OpenAI, a Linux server with Docker, a storage bucket, Firebase for sign-in, email and, if you want HTTPS, a domain connect to Blacksmith Studio on your server, which makes a branch for each ticket, pull requests a person reviews, and deploys to servers you own"
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      <text x={L.inputsX} y={L.labelY} {...DIAGRAM_LABEL}>
        YOU BRING
      </text>
      <text x={L.outputsX} y={L.labelY} {...DIAGRAM_LABEL}>
        IT MAKES
      </text>

      {L.inputPaths.map((d, index) => (
        <DiagramLine key={d} id={path(`in-${index}`)} d={d} arrowId={arrow} />
      ))}
      {L.outputPaths.map((d, index) => (
        <DiagramLine key={d} id={path(`out-${index}`)} d={d} arrowId={arrow} />
      ))}

      {HUB_INPUTS.map((node, index) => (
        <DiagramBox
          key={node.title}
          node={node}
          x={L.inputsX}
          y={L.inputTops[index]!}
          width={L.side.width}
          height={L.side.height}
        />
      ))}
      {HUB_OUTPUTS.map((node, index) => (
        <DiagramBox
          key={node.title}
          node={node}
          x={L.outputsX}
          y={L.outputTops[index]!}
          width={L.side.width}
          height={L.side.height}
        />
      ))}

      <rect
        className="diagram-motion"
        x={L.hub.x}
        y={L.hub.y}
        width={L.hub.width}
        height={L.hub.height}
        rx={18}
        stroke="white"
        strokeWidth={1.5}
        opacity={0}
      >
        <animate attributeName="opacity" values="0.5;0" dur="2.4s" repeatCount="indefinite" />
        <animate attributeName="stroke-width" values="1.5;14" dur="2.4s" repeatCount="indefinite" />
      </rect>
      <rect x={L.hub.x} y={L.hub.y} width={L.hub.width} height={L.hub.height} rx={18} {...DIAGRAM_HUB_BOX} />
      <foreignObject x={centreX - LOGO / 2} y={L.hub.y + 34} width={LOGO} height={LOGO}>
        <StudioMark boxSize={`${LOGO}px`} />
      </foreignObject>
      <text x={centreX} y={L.hub.y + 108} textAnchor="middle" fill="white" fontSize={15} fontWeight={500}>
        {HUB_CENTRE.title}
      </text>
      <text x={centreX} y={L.hub.y + 128} textAnchor="middle" fill="rgba(255,255,255,0.62)" fontSize={11.5}>
        {HUB_CENTRE.detail}
      </text>

      {L.inputPaths.map((d, index) => (
        <DiagramPacket key={d} pathId={path(`in-${index}`)} seconds={2.2} delay={index * 0.55} />
      ))}
      {L.outputPaths.map((d, index) => (
        <DiagramPacket key={d} pathId={path(`out-${index}`)} seconds={2.2} delay={1.4 + index * 0.55} />
      ))}
    </DiagramCanvas>
  )
}
