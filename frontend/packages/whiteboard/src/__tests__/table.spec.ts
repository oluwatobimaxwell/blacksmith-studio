import { describe, expect, it } from 'vitest'
import { applyCanvasEdits } from '../edits/apply-canvas-edits'
import { registerElements } from '../elements/register-elements'
import type { TableElement } from '../elements/table/table-element'
import { tableDefinition } from '../elements/table/table-definition'
import { withColumn, withRow } from '../elements/table/table-cells'
import { tableLayout } from '../elements/table/table-layout'
import { EMPTY_BOARD, type BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const table: TableElement = {
  id: 't',
  type: 'table',
  x: 0,
  y: 0,
  rows: [
    ['Plan', 'Price'],
    ['Team', '$20'],
  ],
}
const boardOf = (element: TableElement): BoardDocument => ({
  ...EMPTY_BOARD,
  elements: { [element.id]: element as unknown as BoardElement },
  order: [element.id],
})

describe('tables', () => {
  it('should type into the cell that was double-clicked, and keep the words there', () => {
    const store = createBoardStore(boardOf(table))
    const secondColumn = tableLayout(table).columns[1]!.x + 5
    const part = tableDefinition.words!.parts!.at(table, { x: secondColumn, y: 50 }, store.getState().board)
    store.getState().startEditing('t', part)
    expect(store.getState().draft).toBe('$20')
    store.getState().typeWords('$25')
    store.getState().finishEditing()
    expect((store.getState().board.elements.t as unknown as TableElement).rows[1]).toEqual(['Team', '$25'])
  })

  it('should move to the next cell with Tab, keeping what was typed', () => {
    const store = createBoardStore(boardOf(table))
    store.getState().startEditing('t')
    store.getState().typeWords('Tier')
    store.getState().editNextPart(false)
    expect(store.getState().editingPart).toBe('0:1')
    expect((store.getState().board.elements.t as unknown as TableElement).rows[0]![0]).toBe('Tier')
  })

  it('should not take a table away when a cell is left empty', () => {
    const store = createBoardStore(boardOf({ ...table, rows: [['', '']] }))
    store.getState().startEditing('t')
    store.getState().finishEditing()
    expect(store.getState().board.elements.t).toBeDefined()
  })

  it('should grow a row with the words of its tallest cell', () => {
    const long = { ...table, rows: [...table.rows, ['Enterprise, with every feature and support', 'Ask']] }
    const [, short, tall] = tableLayout(long).rows
    expect(tall!.h).toBeGreaterThan(short!.h)
  })

  it('should add rows and columns, the new column at a new one width', () => {
    const grown = withColumn(withRow(table))
    expect(grown.rows).toHaveLength(3)
    expect(grown.rows.every((cells) => cells.length === 3)).toBe(true)
    expect(tableLayout(grown).columns).toHaveLength(3)
  })

  it("should take the agent's rows, with as many columns as its longest row", () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      {
        add: [
          {
            id: 'p',
            type: 'table',
            rows: [
              ['A', 'B', 'C'],
              ['1', '2', '3'],
            ],
            row: 0,
            col: 0,
          },
        ],
      },
    ])
    expect(tableLayout(board.elements.p as unknown as TableElement).columns).toHaveLength(3)
  })
})
