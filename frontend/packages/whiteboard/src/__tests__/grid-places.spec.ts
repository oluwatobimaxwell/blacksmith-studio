import { describe, expect, it } from 'vitest'
import { gridPlaces, type GridCell } from '../edits/grid-places'

const cell = (id: string, row: number, col: number, more: Partial<GridCell> = {}): GridCell => ({
  id,
  row,
  col,
  w: 160,
  h: 80,
  isText: false,
  ...more,
})

describe('gridPlaces', () => {
  it('should centre boxes of a row on one line and of a column on another, so arrows run straight', () => {
    const places = gridPlaces([cell('a', 0, 0), cell('b', 0, 1, { w: 200, h: 120 }), cell('c', 1, 0)], [], [], {
      x: 0,
      y: 0,
    })
    const middle = (id: string) => ({
      x: places.get(id)!.x + places.get(id)!.w / 2,
      y: places.get(id)!.y + places.get(id)!.h / 2,
    })

    expect(middle('a').y).toBe(middle('b').y)
    expect(middle('a').x).toBe(middle('c').x)
    expect(places.get('b')!.x - (places.get('a')!.x + places.get('a')!.w)).toBeGreaterThanOrEqual(64)
  })

  it('should leave room for a label between the cells a labelled arrow joins', () => {
    const plain = gridPlaces([cell('a', 0, 0), cell('b', 0, 1)], [{ from: 'a', to: 'b' }], [], { x: 0, y: 0 })
    const labelled = gridPlaces([cell('a', 0, 0), cell('b', 0, 1)], [{ from: 'a', to: 'b', label: 'reads' }], [], {
      x: 0,
      y: 0,
    })

    expect(labelled.get('b')!.x - plain.get('b')!.x).toBe(80)
  })

  it('should set words at their cell left and start the grid at its origin', () => {
    const places = gridPlaces([cell('title', 0, 0, { isText: true, w: 400, h: 40 }), cell('a', 1, 0)], [], [], {
      x: 100,
      y: 50,
    })

    expect(places.get('title')!.x).toBe(100)
    expect(places.get('a')!.x).toBe(100)
  })

  it('should wrap each group round what it holds and keep two groups apart', () => {
    const places = gridPlaces(
      [cell('a', 0, 0, { in: 'left' }), cell('b', 0, 1, { in: 'right' })],
      [],
      ['left', 'right'],
      { x: 0, y: 0 },
    )
    const [left, right] = [places.get('left')!, places.get('right')!]

    expect(left.x).toBeLessThan(places.get('a')!.x)
    expect(left.y).toBeLessThan(places.get('a')!.y)
    expect(right.x).toBeGreaterThan(left.x + left.w)
  })
})
