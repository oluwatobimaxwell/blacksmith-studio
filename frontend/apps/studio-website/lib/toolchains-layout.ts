import { diagramCurve } from './diagram-curve'

const ROW = { top: 52, height: 56, step: 82 }
const rowTops = [0, 1, 2].map((index) => ROW.top + index * ROW.step)
const rowMids = rowTops.map((top) => top + ROW.height / 2)
const WRITER = { x: 24, y: rowTops[1]!, width: 170, height: ROW.height }
const CACHE = { x: 270, y: ROW.top, width: 210, height: rowTops[2]! + ROW.height - ROW.top }
const BOX = { x: 568, width: 208 }

/** Where the toolchains diagram's boxes sit, in its own units: the SVG scales them to its width. */
export const TOOLCHAINS_LAYOUT = {
  width: 800,
  height: 280,
  rowTops,
  rowHeight: ROW.height,
  labelY: ROW.top - 16,
  writer: WRITER,
  cache: CACHE,
  box: BOX,
  /** From the launcher into the shared copy. */
  write: `M${WRITER.x + WRITER.width} ${rowMids[1]}H${CACHE.x}`,
  /** From the shared copy to each box, read-only. */
  reads: rowMids.map((y) => diagramCurve(CACHE.x + CACHE.width, rowMids[1]!, BOX.x, y)),
}
