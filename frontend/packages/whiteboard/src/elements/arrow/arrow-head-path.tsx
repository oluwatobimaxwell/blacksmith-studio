import type { Point } from '../../model/geometry'
import type { ArrowHead } from './arrow-element'

const SIZE = 8

interface Props {
  head: ArrowHead
  tip: Point
  /** The point the last piece of line comes from. */
  from: Point
  color: string
  /** The line's width, which the head grows with. */
  width: number
}

/** The end of an arrow: a slim filled point with rounded joins, or a dot, turned along its last piece of line. */
export function ArrowHeadPath({ head, tip, from, color, width }: Props) {
  if (head === 'none') return null
  const size = SIZE * (0.6 + 0.27 * width)
  if (head === 'circle') return <circle cx={tip.x} cy={tip.y} r={size / 2.5} fill={color} />
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x)
  const wing = (turn: number) => ({
    x: tip.x - size * Math.cos(angle + turn),
    y: tip.y - size * Math.sin(angle + turn),
  })
  const [left, right] = [wing(0.42), wing(-0.42)]
  return (
    <path
      d={`M${tip.x},${tip.y} L${left.x},${left.y} L${right.x},${right.y} Z`}
      fill={color}
      stroke={color}
      strokeWidth={1}
      strokeLinejoin="round"
    />
  )
}
