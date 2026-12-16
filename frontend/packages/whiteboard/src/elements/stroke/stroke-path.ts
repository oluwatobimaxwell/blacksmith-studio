import type { Point } from '../../model/geometry'

/** A smooth line through points: curves through the middles between them, so a hand-drawn line has no corners. One
 *  point is a dot. */
export function strokePath(points: readonly Point[]): string {
  const [first, ...rest] = points
  if (!first) return ''
  if (!rest.length) return `M ${first.x} ${first.y} l 0.01 0`
  const curves = rest.slice(0, -1).map((point, at) => {
    const next = rest[at + 1]!
    return `Q ${point.x} ${point.y} ${(point.x + next.x) / 2} ${(point.y + next.y) / 2}`
  })
  const last = rest[rest.length - 1]!
  return [`M ${first.x} ${first.y}`, ...curves, `L ${last.x} ${last.y}`].join(' ')
}
