import { describe, expect, it, vi } from 'vitest'
import { centreBoard } from '../canvas/centre-board'
import { fromMap, MAP_SIZE, mapFrame, onMap } from '../chrome/board-map/utils/map-frame'
import { mapBlocks } from '../chrome/board-map/utils/map-blocks'
import { registerElements } from '../elements/register-elements'
import type { BoardDocument } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const board: BoardDocument = {
  version: 1,
  order: ['group', 'a', 'b', 'line'],
  elements: {
    group: { id: 'group', type: 'container', x: -20, y: -20, w: 640, h: 340, title: 'Area' },
    a: { id: 'a', type: 'shape', kind: 'rectangle', x: 0, y: 0, w: 200, h: 100, text: 'A' },
    b: { id: 'b', type: 'shape', kind: 'rectangle', x: 400, y: 200, w: 200, h: 100, text: 'B' },
    line: { id: 'line', type: 'arrow', x: 200, y: 50, end: { x: 400, y: 250 } },
  },
} as unknown as BoardDocument

describe('board map', () => {
  it('should draw each element as its type shows on the map: groups outlined, lines left out', () => {
    expect(mapBlocks(board).map(({ id, outline }) => [id, outline])).toEqual([
      ['group', true],
      ['a', false],
      ['b', false],
    ])
  })

  it('should fit everything on the board and the part in view in the map, and read a point back', () => {
    const frame = mapFrame({ x: 0, y: 0, w: 600, h: 300 }, { x: 1000, y: 0, w: 400, h: 300 })
    const all = onMap(frame, { x: 0, y: 0, w: 1400, h: 300 })
    expect(all.x).toBeGreaterThanOrEqual(0)
    expect(all.x + all.w).toBeLessThanOrEqual(MAP_SIZE.width)
    expect(fromMap(frame, { x: all.x, y: all.y })).toEqual({ x: expect.closeTo(0), y: expect.closeTo(0) })
  })

  it('should centre the board on everything on it, and leave an empty board where it is', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const store = createBoardStore(board, undefined, { x: 5000, y: 5000, zoom: 1 })
    store.getState().setScreen({ width: 1200, height: 800 })
    centreBoard(store)
    const { view } = store.getState()
    expect(view.x + 600 / view.zoom).toBeCloseTo(300)
    expect(view.y + 400 / view.zoom).toBeCloseTo(150)

    const empty = createBoardStore({ ...board, order: [], elements: {} }, undefined, { x: 7, y: 8, zoom: 1 })
    centreBoard(empty)
    expect(empty.getState().view).toEqual({ x: 7, y: 8, zoom: 1 })
    vi.unstubAllGlobals()
  })
})
