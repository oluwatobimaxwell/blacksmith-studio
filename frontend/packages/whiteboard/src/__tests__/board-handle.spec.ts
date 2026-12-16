import { describe, expect, it, vi } from 'vitest'
import { registerElements } from '../elements/register-elements'
import { createBoardHandle } from '../handle/create-board-handle'
import { boardOf } from '../model/board-of'
import type { BoardElement } from '../model/board-element'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const api = { id: 'a', type: 'shape', kind: 'rounded', x: 0, y: 0, w: 100, h: 60, text: 'Upload API' } as BoardElement
const table = {
  id: 't',
  type: 'table',
  x: 300,
  y: 0,
  rows: [
    ['Plan', 'Price'],
    ['Team', '$20'],
  ],
} as unknown as BoardElement

const setUp = () => {
  const store = createBoardStore(boardOf([api, table]))
  return { store, handle: createBoardHandle(store) }
}

describe('board handle', () => {
  it('should name the element under a point by its words, every cell of a table', () => {
    const { handle } = setUp()
    expect(handle.elementAt({ x: 50, y: 30 })).toEqual({ id: 'a', label: 'Upload API' })
    expect(handle.elementAt({ x: 310, y: 10 })?.label).toBe('Plan · Price · Team · $20')
    expect(handle.elementAt({ x: -500, y: -500 })).toBeNull()
  })

  it('should pin to an element top right corner, and to nothing once it is gone', () => {
    const { store, handle } = setUp()
    expect(handle.pinOf('a')).toEqual({ x: 100, y: 0 })
    store.getState().remove(['a'])
    expect(handle.pinOf('a')).toBeNull()
  })

  it('should bring a point into the middle of the view, and turn points both ways', () => {
    const { store, handle } = setUp()
    store.getState().setScreen({ width: 800, height: 600 })
    handle.reveal({ x: 1000, y: 500 })
    expect(handle.toScreen({ x: 1000, y: 500 })).toEqual({ x: 400, y: 300 })
    expect(handle.toBoard({ x: 400, y: 300 })).toEqual({ x: 1000, y: 500 })
  })

  it('should tell its listener when the board or its view changes, and stop when asked', () => {
    const { store, handle } = setUp()
    const listener = vi.fn()
    const stop = handle.subscribe(listener)
    store.getState().setView({ x: 5, y: 5, zoom: 1 })
    store.getState().select(['a'])
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
    store.getState().setView({ x: 0, y: 0, zoom: 1 })
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
