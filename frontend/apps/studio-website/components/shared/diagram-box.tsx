import type { DiagramNode } from '@/data/diagrams/diagram-node'
import { DIAGRAM_BOX } from '@/lib/diagram-style'

interface Props {
  node: DiagramNode
  x: number
  y: number
  width: number
  height: number
  /** The one that matters most in its column: its name set larger. */
  isProminent?: boolean
}

/** One box in a diagram: dark glass over the wallpaper, a title and a line under it. */
export function DiagramBox({ node, x, y, width, height, isProminent = false }: Props) {
  const middle = x + width / 2
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={10} {...DIAGRAM_BOX} />
      <text
        x={middle}
        y={y + height / 2 - (isProminent ? 4 : 3)}
        textAnchor="middle"
        fill="white"
        fontSize={isProminent ? 19 : 14}
        fontWeight={500}
      >
        {node.title}
      </text>
      <text
        x={middle}
        y={y + height / 2 + (isProminent ? 17 : 14)}
        textAnchor="middle"
        fill="rgba(255,255,255,0.62)"
        fontSize={11.5}
      >
        {node.detail}
      </text>
    </g>
  )
}
