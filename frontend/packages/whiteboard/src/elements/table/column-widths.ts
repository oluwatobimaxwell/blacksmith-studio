import { COLUMN_WIDTH, type TableElement } from './table-element'

/** A table's column widths, one for each column its longest row has: a width not given is a new column's. */
export function columnWidths(table: TableElement): number[] {
  const count = Math.max(1, ...table.rows.map((cells) => cells.length))
  return Array.from({ length: count }, (_, at) => table.widths?.[at] ?? COLUMN_WIDTH)
}
