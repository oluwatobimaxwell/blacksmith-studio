'use client'

import { DiagramBox, DiagramCanvas, DiagramLine, DiagramPacket, useDiagramIds } from '@/components/shared'
import { BOX_RETURNS, BOX_STATES } from '@/data/diagrams/box-lifecycle'
import { DIAGRAM_LABEL } from '@/lib/diagram-style'
import { BOX_LIFECYCLE_LAYOUT as L } from '@/lib/box-lifecycle-layout'

/** One box's day, as dots: it starts from the base, goes idle and resumes, goes idle again and is put away, and is
 *  restored from the bucket. Each step waits for the one before it. */
const STEPS = [
  { line: 'forward-0', seconds: 0.6, delay: 0 },
  { line: 'forward-1', seconds: 0.6, delay: 0.9 },
  { line: 'resume', seconds: 1, delay: 1.8 },
  { line: 'forward-1', seconds: 0.6, delay: 3.1 },
  { line: 'forward-2', seconds: 0.6, delay: 4 },
  { line: 'restore', seconds: 1.4, delay: 4.9 },
]
const CYCLE = 6.8

/** Where an agent's box is over its life: started from the project base, at work, suspended on its server when idle
 *  an hour, archived to the bucket when idle a day, and brought back to work from either. */
export function BoxLifecycleDiagram() {
  const { path, arrow } = useDiagramIds()
  return (
    <DiagramCanvas
      label="A new box starts from the project base, with the default branch and its dependencies already installed. Idle for an hour, its container is removed and its disk kept on the server; it resumes in about a second. Idle for a day, its disk is sealed and moved to the bucket; it is restored as fast as it downloads. There is only ever one copy."
      width={L.width}
      height={L.height}
      arrowId={arrow}
    >
      {BOX_STATES.map(({ label }, index) => (
        <text key={label} x={L.xs[index]} y={L.labelY} {...DIAGRAM_LABEL}>
          {label}
        </text>
      ))}

      {L.forward.map((d, index) => (
        <DiagramLine key={d} id={path(`forward-${index}`)} d={d} arrowId={arrow} />
      ))}
      <DiagramLine id={path('resume')} d={L.resume} arrowId={arrow} />
      <DiagramLine id={path('restore')} d={L.restore} arrowId={arrow} />

      {BOX_STATES.map(({ node }, index) => (
        <DiagramBox key={node.title} node={node} x={L.xs[index]!} y={L.top} width={L.boxWidth} height={L.boxHeight} />
      ))}

      <text x={L.resumeLabel.x} y={L.resumeLabel.y} textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize={11.5}>
        {BOX_RETURNS.resume}
      </text>
      <text x={L.restoreLabel.x} y={L.restoreLabel.y} textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize={11.5}>
        {BOX_RETURNS.restore}
      </text>

      {STEPS.map((step) => (
        <DiagramPacket
          key={`${step.line}-${step.delay}`}
          pathId={path(step.line)}
          seconds={step.seconds}
          every={CYCLE}
          delay={step.delay}
        />
      ))}
    </DiagramCanvas>
  )
}
