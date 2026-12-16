import type { WordsLook } from '../../registry/element-definition'
import { colourOf, PAGE_INK } from '../shared/board-colours'
import { CELL_SIZE, type TableElement } from './table-element'
import { cellOf } from './table-parts'

/** A cell's words: the header row bold in the table's colour's ink, the rest in the page's. */
export function tableLook(table: TableElement, part?: string): WordsLook {
  return cellOf(part).row === 0
    ? { ink: colourOf(table.color, table.tint).ink, bold: true, size: CELL_SIZE }
    : { ink: PAGE_INK, size: CELL_SIZE }
}
