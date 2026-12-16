import type { Point, Rect } from '../../model/geometry'
import { wordsGuess } from '../shared/words-guess'
import { columnWidths } from './column-widths'
import { CELL_INSET, CELL_SIZE, LEAST_ROW, type TableElement } from './table-element'

/** Where a table's columns and rows sit from its corner, and its whole size. */
export interface TableLayout {
  columns: { x: number; w: number }[]
  rows: { y: number; h: number }[]
  w: number
  h: number
}

/** A table laid out: each column its width, each row as tall as the words of its tallest cell. */
export function tableLayout(table: TableElement): TableLayout {
  const widths = columnWidths(table)
  const columns = runs(widths).map(([x, w]) => ({ x, w }))
  const heights = table.rows.map((row) =>
    Math.max(
      LEAST_ROW,
      ...row.map((text, at) => {
        const wrap = Math.max(1, (widths[at] ?? 0) - 2 * CELL_INSET)
        return wordsGuess(text, CELL_SIZE, wrap).h + 2 * CELL_INSET
      }),
    ),
  )
  const rows = runs(heights).map(([y, h]) => ({ y, h }))
  return { columns, rows, w: sum(widths), h: sum(heights) }
}

/** All the sizes together. */
const sum = (sizes: readonly number[]) => sizes.reduce((total, size) => total + size, 0)

/** Each size with where it starts, one after another from zero. */
function runs(sizes: readonly number[]): [number, number][] {
  let at = 0
  return sizes.map((size) => {
    const run: [number, number] = [at, size]
    at += size
    return run
  })
}

/** The box of one cell on the board. */
export function cellBox(table: TableElement, row: number, column: number): Rect {
  const layout = tableLayout(table)
  const [across, down] = [layout.columns[column], layout.rows[row]]
  return { x: table.x + (across?.x ?? 0), y: table.y + (down?.y ?? 0), w: across?.w ?? 0, h: down?.h ?? 0 }
}

/** The cell a point on the board lands in, if any. */
export function cellAt(table: TableElement, point: Point): { row: number; column: number } | null {
  const layout = tableLayout(table)
  const [x, y] = [point.x - table.x, point.y - table.y]
  const column = layout.columns.findIndex((span) => x >= span.x && x < span.x + span.w)
  const row = layout.rows.findIndex((span) => y >= span.y && y < span.y + span.h)
  return column === -1 || row === -1 ? null : { row, column }
}
