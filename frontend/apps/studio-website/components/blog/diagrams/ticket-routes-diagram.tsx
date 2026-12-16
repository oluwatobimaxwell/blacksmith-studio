'use client'

import { DiagramBox, DiagramCanvas, DiagramLine, DiagramPacket, useDiagramIds } from '@/components/shared'
import { PULL_REQUEST_NODE, REVIEWER_NODE, TICKET_NODE, TICKET_ROUTES } from '@/data/diagrams/ticket-routes'
import { DIAGRAM_HUB_BOX, DIAGRAM_LABEL } from '@/lib/diagram-style'
import { TICKET_ROUTES_LAYOUT as L } from '@/lib/ticket-routes-layout'

/** How long each kind of work holds the stage, and how long its dots take to travel. */
const TURN = 1.8
const TO_TEAMMATE = 0.8
const TO_REVIEW = 0.7
const CYCLE = TURN * TICKET_ROUTES.length

/** A ticket on the left takes each kind of work in turn, and a dot runs to the teammate who builds it, that teammate
 *  lit, then on to the pull request, which Lars reviews and never builds. */
export function TicketRoutesDiagram() {
  const { path, arrow } = useDiagramIds()
  const ticketX = L.ticket.x + L.ticket.width / 2
  return (
    <DiagramCanvas
      label="A ticket's kind of work picks who builds it: frontend goes to Ravi, backend and AI engineering to Tunde, database to Rosa, design to Mei, DevOps to Yusuf, QA to Farah, security to Aleks, and full-stack, mobile, ML and the rest to Maya. Whoever builds it opens a pull request, which Lars, the Staff Engineer, reviews. Lars never builds."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      <text x={L.ticket.x} y={L.labelY} {...DIAGRAM_LABEL}>
        THE TICKET
      </text>
      <text x={L.teammate.x} y={L.labelY} {...DIAGRAM_LABEL}>
        WHO BUILDS IT
      </text>
      <text x={L.pr.x} y={L.labelY} {...DIAGRAM_LABEL}>
        WHO REVIEWS IT
      </text>

      {L.inPaths.map((d, index) => (
        <DiagramLine key={d} id={path(`in-${index}`)} d={d} arrowId={arrow} />
      ))}
      {L.outPaths.map((d, index) => (
        <DiagramLine key={d} id={path(`out-${index}`)} d={d} arrowId={arrow} />
      ))}
      <DiagramLine id={path('review')} d={L.toReviewer} arrowId={arrow} />

      <rect {...L.ticket} rx={14} {...DIAGRAM_HUB_BOX} />
      <text x={ticketX} y={L.ticket.y + 32} textAnchor="middle" fill="white" fontSize={15} fontWeight={500}>
        {TICKET_NODE.title}
      </text>
      <text
        className="diagram-still"
        x={ticketX}
        y={L.ticket.y + 54}
        textAnchor="middle"
        fill="rgba(255,255,255,0.62)"
        fontSize={12}
      >
        {TICKET_NODE.detail}
      </text>
      {TICKET_ROUTES.map((route, index) => (
        <text
          key={route.kind}
          className="diagram-motion"
          x={ticketX}
          y={L.ticket.y + 54}
          textAnchor="middle"
          fill="rgba(255,255,255,0.85)"
          fontSize={12}
          opacity={0}
        >
          {route.kind}
          <animate
            attributeName="opacity"
            values="1;0"
            keyTimes={`0;${TURN / CYCLE}`}
            calcMode="discrete"
            dur={`${CYCLE}s`}
            begin={`${index * TURN}s`}
            repeatCount="indefinite"
          />
        </text>
      ))}

      {TICKET_ROUTES.map((route, index) => (
        <g key={route.title}>
          <DiagramBox
            node={route}
            x={L.teammate.x}
            y={L.rowTops[index]!}
            width={L.teammate.width}
            height={L.rowHeight}
          />
          <rect
            className="diagram-motion"
            x={L.teammate.x}
            y={L.rowTops[index]!}
            width={L.teammate.width}
            height={L.rowHeight}
            rx={10}
            stroke="white"
            strokeWidth={1.4}
            opacity={0}
          >
            <animate
              attributeName="opacity"
              values="0;0.9;0"
              keyTimes={`0;${TO_TEAMMATE / CYCLE};${TURN / CYCLE}`}
              dur={`${CYCLE}s`}
              begin={`${index * TURN}s`}
              repeatCount="indefinite"
            />
          </rect>
        </g>
      ))}

      <DiagramBox node={PULL_REQUEST_NODE} x={L.pr.x} y={L.pr.y} width={L.pr.width} height={L.pr.height} />
      <DiagramBox
        node={REVIEWER_NODE}
        x={L.reviewer.x}
        y={L.reviewer.y}
        width={L.reviewer.width}
        height={L.reviewer.height}
      />

      {TICKET_ROUTES.map((route, index) => (
        <g key={route.title}>
          <DiagramPacket pathId={path(`in-${index}`)} seconds={TO_TEAMMATE} every={CYCLE} delay={index * TURN} />
          <DiagramPacket
            pathId={path(`out-${index}`)}
            seconds={TO_REVIEW}
            every={CYCLE}
            delay={index * TURN + TO_TEAMMATE}
          />
        </g>
      ))}
      <DiagramPacket pathId={path('review')} seconds={0.5} every={TURN} delay={TO_TEAMMATE + TO_REVIEW} />
    </DiagramCanvas>
  )
}
