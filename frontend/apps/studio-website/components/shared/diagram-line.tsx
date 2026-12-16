import { DIAGRAM_LINE } from '@/lib/diagram-style'

interface Props {
  /** Its id, for the dots that travel it. */
  id: string
  d: string
  arrowId: string
}

/** One of a diagram's lines, ending in an arrowhead. */
export function DiagramLine({ id, d, arrowId }: Props) {
  return <path id={id} d={d} stroke={DIAGRAM_LINE} strokeWidth={1.4} markerEnd={`url(#${arrowId})`} />
}
