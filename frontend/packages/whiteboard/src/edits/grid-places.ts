import { unionOf, type Rect } from '../model/geometry'

/** One element the agent placed in a cell: its size, whether it is words with no box, and the group it sits in. */
export interface GridCell {
  id: string
  row: number
  col: number
  w: number
  h: number
  isText: boolean
  in?: string
}

/** Room between cells: where an arrow runs between them, and where that arrow carries a label. */
const GAP = 64
const LABELLED_GAP = 144
/** Room round what a group holds, more on top for its name, and kept between two groups side by side. */
const GROUP_ROOM = { top: 56, side: 40 }

/** The frame round what a group holds: room for its name above, and a margin on the other sides. */
export const framed = (held: Rect): Rect => ({
  x: held.x - GROUP_ROOM.side,
  y: held.y - GROUP_ROOM.top,
  w: held.w + 2 * GROUP_ROOM.side,
  h: held.h + GROUP_ROOM.top + GROUP_ROOM.side,
})
const BETWEEN_GROUPS = 16

/** The start of each line of cells along one axis: each line as wide as the widest cell anywhere, the room after it
 *  wide enough for a label where a labelled arrow crosses it, and for two groups' edges where groups meet across it. */
function starts(lines: number, size: number, gapAfter: (line: number) => number) {
  const at = [0]
  for (let line = 1; line < lines; line++) at.push(at[line - 1]! + size + gapAfter(line - 1))
  return at
}

/** Where the agent's cells put each element and each group: a grid whose cells are all as large as its largest box,
 *  each box centred in its cell so arrows between neighbours run straight, words set at their cell's left. The top
 *  left cell's corner is at `origin`. */
export function gridPlaces(
  cells: readonly GridCell[],
  arrows: readonly { from: string; to: string; label?: string }[],
  groups: readonly string[],
  origin: { x: number; y: number },
): Map<string, Rect> {
  const byId = new Map(cells.map((cell) => [cell.id, cell]))
  const boxes = cells.filter((cell) => !cell.isText)
  const width = Math.max(0, ...boxes.map((cell) => cell.w))
  const height = Math.max(0, ...boxes.map((cell) => cell.h))
  const labelled = arrows.filter((arrow) => arrow.label).map((arrow) => [byId.get(arrow.from), byId.get(arrow.to)])
  const crossed = (axis: 'col' | 'row', line: number) =>
    labelled.some(([a, b]) => a && b && Math.min(a[axis], b[axis]) <= line && Math.max(a[axis], b[axis]) > line)
  const groupsMeet = (axis: 'col' | 'row', line: number) => {
    const holders = (at: number) => new Set(cells.filter((cell) => cell[axis] === at).map((cell) => cell.in))
    const [here, next] = [holders(line), holders(line + 1)]
    return [...here].some((group) => [...next].some((other) => other !== group))
  }
  const gapAfter = (axis: 'col' | 'row') => (line: number) =>
    (crossed(axis, line) ? LABELLED_GAP : GAP) +
    (groupsMeet(axis, line)
      ? (axis === 'col' ? 2 * GROUP_ROOM.side : GROUP_ROOM.top + GROUP_ROOM.side) + BETWEEN_GROUPS
      : 0)
  const cols = starts(Math.max(0, ...cells.map((cell) => cell.col)) + 1, width, gapAfter('col'))
  const rows = starts(Math.max(0, ...cells.map((cell) => cell.row)) + 1, height, gapAfter('row'))

  const places = new Map<string, Rect>()
  for (const cell of cells) {
    const [left, top] = [origin.x + cols[cell.col]!, origin.y + rows[cell.row]!]
    places.set(cell.id, {
      x: cell.isText ? left : left + (width - cell.w) / 2,
      y: top + (height - cell.h) / 2,
      w: cell.w,
      h: cell.h,
    })
  }
  for (const group of groups) {
    const held = unionOf(cells.filter((cell) => cell.in === group).map((cell) => places.get(cell.id)!))
    if (!held) continue
    places.set(group, framed(held))
  }
  return places
}
