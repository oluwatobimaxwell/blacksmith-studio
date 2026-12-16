import { crosses, type Point, type Rect } from '../../model/geometry'

/** What a route costs: passing through a box far more than anything, then each turn, then its length. */
const THROUGH = 1000
const TURN = 30

export function routeCost(route: readonly Point[], boxes: readonly Rect[]) {
  const pieces = route.slice(1).map((to, at) => [route[at]!, to] as const)
  const through = pieces.reduce((count, [a, b]) => count + boxes.filter((box) => crosses(a, b, box)).length, 0)
  const length = pieces.reduce((total, [a, b]) => total + Math.abs(b.x - a.x) + Math.abs(b.y - a.y), 0)
  return through * THROUGH + (pieces.length - 1) * TURN + length
}
