import type { BoardDocument } from '../../model/board-document'
import { contains, encloses, type Point, type Rect } from '../../model/geometry'
import { boundsOfElement } from '../../registry/element-geometry'
import type { ContainerElement } from './container-element'
import { EDGE_REACH, TITLE_HEIGHT } from './container-sizes'

/** The strip along a group's top its title is typed in. */
export const titleBox = ({ x, y, w }: ContainerElement): Rect => ({ x, y, w, h: TITLE_HEIGHT })

/** Whether a point picks a group: on its title strip or near its edge, so what lies inside it, and empty room in it,
 *  stay free to press. */
export function hitsContainer(container: ContainerElement, point: Point) {
  const { x, y, w, h } = container
  const inside = contains({ x, y, w, h }, point)
  const nearEdge =
    Math.abs(point.x - x) <= EDGE_REACH ||
    Math.abs(point.x - (x + w)) <= EDGE_REACH ||
    Math.abs(point.y - y) <= EDGE_REACH ||
    Math.abs(point.y - (y + h)) <= EDGE_REACH
  return contains(titleBox(container), point) || (contains({ x, y, w, h }, point, EDGE_REACH) && (!inside || nearEdge))
}

/** What a group holds: every element in front of it whose box lies wholly inside it. */
export function heldBy(container: ContainerElement, board: BoardDocument): string[] {
  const behind = board.order.indexOf(container.id)
  return board.order.slice(behind + 1).filter((id) => {
    const element = board.elements[id]
    const box = element && boundsOfElement(element, board)
    return !!box && encloses(container, box)
  })
}
