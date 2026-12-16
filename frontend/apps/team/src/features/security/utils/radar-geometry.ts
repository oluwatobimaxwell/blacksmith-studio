import type { FindingSeverity } from './security-finding'

/** The hub at the centre, as a share of the dial's radius: the repository. */
export const HUB_RADIUS = 0.16

/** How far out a threat sits, by how bad it is: the worst nearest the centre. Each is a ring on the dial. */
export const SEVERITY_RADIUS: Record<FindingSeverity, number> = { critical: 0.34, high: 0.52, medium: 0.68, low: 0.83 }

/** The ring the files of a folder are marked on, just inside the rim. */
export const FILE_RADIUS = 0.93

/** Where the dial sits in the radar's square, and where the folders' names sit round it, as a share of half the
 *  square. */
export const DIAL_SHARE = 0.74
export const LABEL_SHARE = 0.82

/** A point `angle` degrees clockwise from the top, `radius` out from the centre of a unit circle. */
export function polarPoint(angle: number, radius: number): { x: number; y: number } {
  const radians = (angle * Math.PI) / 180
  return { x: Math.sin(radians) * radius, y: -Math.cos(radians) * radius }
}

/** Where a point sits in a square box, as percentages from its top left. */
export function radarPosition(angle: number, radius: number): { left: string; top: string } {
  const { x, y } = polarPoint(angle, radius)
  return { left: `${50 + x * 50}%`, top: `${50 + y * 50}%` }
}

/** How to shift a label at `angle` so it grows away from the dial: leftward on the left, upward at the top. */
export function labelShift(angle: number): string {
  const { x, y } = polarPoint(angle, 1)
  return `translate(${-50 + x * 50}%, ${-50 + y * 50}%)`
}

/** The SVG path of a ring's slice from `start` to `end` degrees, between two radii of a unit circle. A slice that is
 *  the whole ring is drawn as two halves, since one arc cannot close on itself. */
export function wedgePath(start: number, end: number, inner: number, outer: number): string {
  if (end - start >= 359.99) return `${wedgePath(0, 180, inner, outer)} ${wedgePath(180, 360, inner, outer)}`
  const large = end - start > 180 ? 1 : 0
  const [a, b, c, d] = [
    polarPoint(start, outer),
    polarPoint(end, outer),
    polarPoint(end, inner),
    polarPoint(start, inner),
  ]
  return `M${a.x} ${a.y} A${outer} ${outer} 0 ${large} 1 ${b.x} ${b.y} L${c.x} ${c.y} A${inner} ${inner} 0 ${large} 0 ${d.x} ${d.y} Z`
}

/** The dial's ticks round the rim, every 5 degrees, longer every 45. */
export function dialTicks(): {
  angle: number
  from: { x: number; y: number }
  to: { x: number; y: number }
  long: boolean
}[] {
  return Array.from({ length: 72 }, (_, index) => {
    const angle = index * 5
    const long = angle % 45 === 0
    return { angle, from: polarPoint(angle, long ? 0.955 : 0.97), to: polarPoint(angle, 0.99), long }
  })
}
