import type { Point } from '../../model/geometry'

/** An SVG path through a route, each bend rounded by up to `radius`, less where the pieces either side are short. */
export function roundedRoute(route: readonly Point[], radius: number): string {
  if (route.length < 2) return ''
  const [first, ...rest] = route
  let d = `M${first!.x},${first!.y}`
  for (let i = 1; i < route.length - 1; i++) {
    const [before, at, after] = [route[i - 1]!, route[i]!, route[i + 1]!]
    const into = Math.hypot(at.x - before.x, at.y - before.y)
    const out = Math.hypot(after.x - at.x, after.y - at.y)
    const r = Math.min(radius, into / 2, out / 2)
    if (!r) {
      d += ` L${at.x},${at.y}`
      continue
    }
    const start = { x: at.x + ((before.x - at.x) / into) * r, y: at.y + ((before.y - at.y) / into) * r }
    const end = { x: at.x + ((after.x - at.x) / out) * r, y: at.y + ((after.y - at.y) / out) * r }
    d += ` L${start.x},${start.y} Q${at.x},${at.y} ${end.x},${end.y}`
  }
  const last = rest.at(-1)!
  return `${d} L${last.x},${last.y}`
}
