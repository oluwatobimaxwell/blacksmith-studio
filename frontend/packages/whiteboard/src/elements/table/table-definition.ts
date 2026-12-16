import type { ElementDefinition } from '../../registry/element-definition'
import { columnWidths } from './column-widths'
import { CELL_INSET, COLUMN_WIDTH, LEAST_COLUMN, type TableElement } from './table-element'
import { withCell } from './table-cells'
import { cellBox, tableLayout } from './table-layout'
import { tableLook } from './table-look'
import { cellOf, tableParts } from './table-parts'
import { TableSizeControl } from './table-size-control'
import { TableView } from './table-view'

const NEW_ROWS = 3
const NEW_COLUMNS = 3

/** Tables: rows and columns of words, a header on top. A new one is three by three, centred where it is made, its first
 *  cell open for typing; Tab moves along the cells. Resizing sets its columns' widths; its rows grow with their words. */
export const tableDefinition: ElementDefinition<TableElement> = {
  type: 'table',
  label: 'Table',
  create: (id, at) => {
    const widths = Array.from({ length: NEW_COLUMNS }, () => COLUMN_WIDTH)
    const table: TableElement = {
      id,
      type: 'table',
      x: at.x,
      y: at.y,
      rows: Array.from({ length: NEW_ROWS }, () => widths.map(() => '')),
      widths,
      color: 'gray',
    }
    const { w, h } = tableLayout(table)
    return { ...table, x: at.x - w / 2, y: at.y - h / 2 }
  },
  bounds: (table) => {
    const { w, h } = tableLayout(table)
    return { x: table.x, y: table.y, w, h }
  },
  connectable: true,
  resize: (table, box) => {
    const scale = box.w / Math.max(1, tableLayout(table).w)
    return {
      ...table,
      x: box.x,
      y: box.y,
      widths: columnWidths(table).map((width) => Math.max(LEAST_COLUMN, Math.round(width * scale))),
    }
  },
  words: {
    get: (table, part) => {
      const { row, column } = cellOf(part)
      return table.rows[row]?.[column] ?? ''
    },
    set: (table, text, part) => {
      const { row, column } = cellOf(part)
      return withCell(table, row, column, text)
    },
    box: (table, _board, part) => {
      const { row, column } = cellOf(part)
      return cellBox(table, row, column)
    },
    layout: { align: 'left', inset: CELL_INSET },
    look: tableLook,
    parts: tableParts,
  },
  View: TableView,
  controls: ['fill', TableSizeControl, 'lock', 'delete'],
}
