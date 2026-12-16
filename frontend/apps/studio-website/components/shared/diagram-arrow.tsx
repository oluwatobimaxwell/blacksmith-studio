import { DIAGRAM_LINE } from '@/lib/diagram-style'

/** The arrowhead a diagram's lines end in, for `markerEnd="url(#id)"`. Goes in the SVG's defs. */
export function DiagramArrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L8 4L0 8z" fill={DIAGRAM_LINE} />
    </marker>
  )
}
