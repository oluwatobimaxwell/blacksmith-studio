import { describe, expect, it } from 'vitest'
import { shapeDefinition } from '../elements/shape/shape-definition'
import { registerElements } from '../elements/register-elements'
import { EMPTY_BOARD } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'
import { makeTool } from '../tools/make-tool'

registerElements()

describe('shape kinds', () => {
  it('should make the kind its tool names, at its own size, centred where the board is pressed', () => {
    const store = createBoardStore(EMPTY_BOARD)
    makeTool('shape', 'cloud').start(store, { point: { x: 0, y: 0 }, shift: false } as never)
    const [made] = Object.values(store.getState().board.elements)
    expect(made).toMatchObject({ type: 'shape', kind: 'cloud', x: -110, y: -70, w: 220, h: 140 })
  })

  it('should make a rounded box when no kind, or one it does not know, is named', () => {
    expect(shapeDefinition.create('a', { x: 0, y: 0 })).toMatchObject({ kind: 'rounded', w: 200, h: 100 })
    expect(shapeDefinition.create('a', { x: 0, y: 0 }, 'star')).toMatchObject({ kind: 'rounded' })
  })

  it('should offer every kind in its menu, the usual one first', () => {
    expect(shapeDefinition.variants?.list[0]?.name).toBe('rounded')
    expect(shapeDefinition.variants?.list.map((variant) => variant.name)).toEqual(
      expect.arrayContaining(['circle', 'document', 'cloud', 'person', 'database']),
    )
  })
})
