import { columnWidths } from './column-widths'
import { COLUMN_WIDTH, type TableElement } from './table-element'

/** A table with one cell's words changed. */
export function withCell(table: TableElement, row: number, column: number, text: string): TableElement {
  return {
    ...table,
    rows: table.rows.map((cells, at) => (at === row ? cells.map((cell, on) => (on === column ? text : cell)) : cells)),
  }
}

/** A table with an empty row added at the bottom. */
export const withRow = (table: TableElement): TableElement => ({
  ...table,
  rows: [...table.rows, columnWidths(table).map(() => '')],
})

/** A table with an empty column added at the right. */
export const withColumn = (table: TableElement): TableElement => ({
  ...table,
  rows: table.rows.map((cells) => [...cells, '']),
  widths: [...columnWidths(table), COLUMN_WIDTH],
})

/** A table with its bottom row taken away, keeping the header and one more. */
export const withoutRow = (table: TableElement): TableElement =>
  table.rows.length > 2 ? { ...table, rows: table.rows.slice(0, -1) } : table

/** A table with its right column taken away, keeping one. */
export const withoutColumn = (table: TableElement): TableElement =>
  columnWidths(table).length > 1
    ? { ...table, rows: table.rows.map((cells) => cells.slice(0, -1)), widths: columnWidths(table).slice(0, -1) }
    : table
