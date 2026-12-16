import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { encloses, unionOf, type Rect } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'
import { framed, gridPlaces, type GridCell } from './grid-places'
import type { Placing } from './new-element'

/** Room left below what is on the board, beside what a note remarks on, and between what is stacked above the cells. */
const BELOW = 120
const BESIDE = 40
const BETWEEN = 40

/** The added elements given their places, below what is on the board: anything without a cell, such as a title or a
 *  summary, stacked first in the order given; then those with cells on one grid, centred in cells as large as the
 *  largest box, a group sized round what it holds; a note beside what it remarks on, outside its group unless the note
 *  is in a group itself. Arrows need no place: they follow what they join. */
export function placedElements(
  board: BoardDocument,
  added: readonly { element: BoardElement; placing: Placing }[],
): BoardElement[] {
  const addedIds = new Set(added.map(({ element }) => element.id))
  const before = unionOf(
    board.order.filter((id) => !addedIds.has(id)).map((id) => boundsOfElement(board.elements[id]!, board)!),
  )
  const origin = before ? { x: before.x, y: before.y + before.h + BELOW } : { x: 0, y: 0 }
  const sizeOf = (element: BoardElement) => boundsOfElement(element, board) ?? { x: 0, y: 0, w: 0, h: 0 }

  const holding = new Set(added.map(({ placing }) => placing.in))
  const stacked = added.filter(
    ({ element, placing }) =>
      !placing.byHand &&
      element.type !== 'arrow' &&
      !holding.has(element.id) &&
      placing.about === undefined &&
      placing.row === undefined,
  )
  const placed = new Map<string, BoardElement>()
  let next = { ...origin }
  for (const { element } of stacked) {
    placed.set(element.id, { ...element, ...next })
    next = { x: origin.x, y: next.y + sizeOf(element).h + BETWEEN }
  }

  const inCells = added.filter(
    ({ placing }) => !placing.byHand && placing.row !== undefined && placing.col !== undefined,
  )
  const cells: GridCell[] = inCells.map(({ element, placing }) => {
    const size = sizeOf(element)
    return {
      id: element.id,
      row: placing.row!,
      col: placing.col!,
      w: size.w,
      h: size.h,
      isText: element.type === 'text',
      in: placing.in,
    }
  })
  const arrows = added
    .map(({ element }) => element)
    .filter((element) => element.type === 'arrow' && typeof element.from === 'string' && typeof element.to === 'string')
    .map((arrow) => ({ from: arrow.from as string, to: arrow.to as string, label: arrow.label as string | undefined }))
  const groups = [...new Set(cells.map((cell) => cell.in).filter((id): id is string => !!id && addedIds.has(id)))]
  const places = cells.length ? gridPlaces(cells, arrows, groups, next) : new Map()
  const reachesAbove = Math.max(0, next.y - Math.min(...[...places.values()].map((box) => box.y)))
  for (const [id, box] of places) {
    const element = added.find((each) => each.element.id === id)!.element
    const sized = element.type === 'container' ? { w: box.w, h: box.h } : {}
    placed.set(id, { ...element, x: box.x, y: box.y + reachesAbove, ...sized })
  }

  const all = (id: string) => placed.get(id) ?? board.elements[id]
  const areaOf = (box: Rect) => {
    const holder = [...new Set([...board.order, ...placed.keys()])]
      .map(all)
      .find((each) => each?.type === 'container' && encloses(sizeOf(each), box))
    return holder ? sizeOf(holder) : box
  }
  for (const { element, placing } of notesInTurn(added, placed)) {
    const target = all(placing.about!)
    if (!target) continue
    const box: Rect = sizeOf(target)
    const beside = placing.in ? box : areaOf(box)
    const note = { ...element, x: beside.x + beside.w + BESIDE, y: box.y }
    placed.set(element.id, note)
    const group = placing.in ? placed.get(placing.in) : undefined
    if (group?.type === 'container') placed.set(group.id, grownRound(group, sizeOf(note)))
  }
  return added.map(({ element }) => placed.get(element.id) ?? element)
}

/** A group grown, if it must be, to frame something placed in it as it frames what it holds. */
function grownRound(group: BoardElement, held: Rect): BoardElement {
  const frame = framed(held)
  const right = Math.max(group.x + (group.w as number), frame.x + frame.w)
  const bottom = Math.max(group.y + (group.h as number), frame.y + frame.h)
  return { ...group, w: right - group.x, h: bottom - group.y }
}

/** The notes placed beside what they are about, each once what it is about has its place: those kept in a group first,
 *  as they may grow it. A note about a note waits for it; a ring of them is placed as it comes. */
function notesInTurn(
  added: readonly { element: BoardElement; placing: Placing }[],
  placed: ReadonlyMap<string, BoardElement>,
) {
  const waiting = [...added]
    .filter(({ element, placing }) => placing.about !== undefined && !placing.byHand && !placed.has(element.id))
    .sort((a, b) => Number(!a.placing.in) - Number(!b.placing.in))
  const waitingIds = new Set(waiting.map(({ element }) => element.id))
  const inTurn: typeof waiting = []
  while (waiting.length) {
    const next = waiting.findIndex(({ placing }) => !waitingIds.has(placing.about!))
    const [ready] = waiting.splice(next === -1 ? 0 : next, 1)
    waitingIds.delete(ready!.element.id)
    inTurn.push(ready!)
  }
  return inTurn
}
