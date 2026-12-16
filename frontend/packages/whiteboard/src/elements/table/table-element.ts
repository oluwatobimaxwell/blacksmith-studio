import type { ElementBase } from '../../model/board-element'
import type { BoardColour } from '../shared/board-colours'

/** Rows and columns of words. The first row is the header, bold and filled with the table's colour. Each column has a
 *  width; each row is as tall as its tallest cell. */
export interface TableElement extends ElementBase {
  type: 'table'
  rows: string[][]
  /** Left out, or short of a column, a column takes a new one's width. */
  widths?: number[]
  color?: BoardColour
  /** How strong its fill is, from 0 for the page to 100 for the whole colour; left out, a soft tint. */
  tint?: number
}

/** A new column's width, in board units. */
export const COLUMN_WIDTH = 160
/** The room round a cell's words. */
export const CELL_INSET = 10
/** The size of a table's words. */
export const CELL_SIZE = 14
/** No row is shorter than this. */
export const LEAST_ROW = 36
/** No column is narrower than this. */
export const LEAST_COLUMN = 48
