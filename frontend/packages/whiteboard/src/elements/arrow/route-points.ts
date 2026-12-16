import { distanceToSegment, unionOf, type Point, type Rect } from '../../model/geometry'

/** The box a route takes. */
export const routeBox = (route: readonly Point[]): Rect =>
  unionOf(route.map((point) => ({ ...point, w: 0, h: 0 }))) ?? { x: 0, y: 0, w: 0, h: 0 }

/** How far a point is from a route. */
export const routeDistance = (route: readonly Point[], point: Point) =>
  Math.min(...route.slice(1).map((to, at) => distanceToSegment(point, route[at]!, to)))

/** The point halfway along a route, where its label sits. */
export function routeMiddle(route: readonly Point[]): Point {
  const pieces = route
    .slice(1)
    .map((to, at) => ({ from: route[at]!, to, length: Math.hypot(to.x - route[at]!.x, to.y - route[at]!.y) }))
  let left = pieces.reduce((total, piece) => total + piece.length, 0) / 2
  for (const piece of pieces) {
    if (left <= piece.length && piece.length) {
      const t = left / piece.length
      return { x: piece.from.x + (piece.to.x - piece.from.x) * t, y: piece.from.y + (piece.to.y - piece.from.y) * t }
    }
    left -= piece.length
  }
  return route[0] ?? { x: 0, y: 0 }
}
