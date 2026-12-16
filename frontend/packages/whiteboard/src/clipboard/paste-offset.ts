import type { Viewport } from '../canvas/viewport'
import { middlePoint } from '../canvas/view-moves'
import { boardOf } from '../model/board-of'
import type { BoardElement } from '../model/board-element'
import { centreOf, unionOf } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'

/** How far pasted elements move so they sit in the middle of the view. */
export function pasteOffset(
  elements: readonly BoardElement[],
  view: Viewport,
  screen: { width: number; height: number },
) {
  const from = boardOf(elements)
  const box = unionOf(elements.map((element) => boundsOfElement(element, from)!).filter(Boolean))
  const middle = middlePoint(view, screen)
  const centre = box ? centreOf(box) : middle
  return { dx: middle.x - centre.x, dy: middle.y - centre.y }
}
