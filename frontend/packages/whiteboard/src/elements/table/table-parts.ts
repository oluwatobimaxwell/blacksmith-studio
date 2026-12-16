import type { WordParts } from '../../registry/element-definition'
import { columnWidths } from './column-widths'
import { cellAt } from './table-layout'
import type { TableElement } from './table-element'

/** A cell named as a part of the table's words, `row:column`. */
export const partOf = (row: number, column: number) => `${row}:${column}`

/** The row and column a part names. */
export function cellOf(part: string | undefined): { row: number; column: number } {
  const [row, column] = (part ?? '0:0').split(':').map(Number)
  return { row: row || 0, column: column || 0 }
}

/** A table's cells as the parts of its words: typed into from the top left, Tab moving along each row and on to the
 *  next, Shift+Tab back. */
export const tableParts: WordParts<TableElement> = {
  at: (table, point) => {
    const cell = cellAt(table, point)
    return cell && partOf(cell.row, cell.column)
  },
  first: () => partOf(0, 0),
  next: (table, part, back) => {
    const columns = columnWidths(table).length
    const { row, column } = cellOf(part)
    const at = row * columns + column + (back ? -1 : 1)
    return at < 0 || at >= table.rows.length * columns ? null : partOf(Math.floor(at / columns), at % columns)
  },
}
