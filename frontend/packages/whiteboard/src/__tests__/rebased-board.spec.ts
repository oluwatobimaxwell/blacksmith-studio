import { describe, expect, it } from 'vitest'
import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { rebasedBoard } from '../model/rebased-board'

const box = (id: string, text: string) =>
  ({ id, type: 'shape', kind: 'rounded', x: 0, y: 0, w: 200, h: 100, text }) as BoardElement
const board = (...elements: BoardElement[]): BoardDocument => ({
  v: 1,
  elements: Object.fromEntries(elements.map((element) => [element.id, element])),
  order: elements.map((element) => element.id),
})

describe('rebasedBoard', () => {
  const base = board(box('a', 'API'), box('b', 'Queue'))

  it('should keep what the agent added while the person changed something else', () => {
    const draft = board(box('a', 'Auth API'), box('b', 'Queue'))
    const server = board(box('a', 'API'), box('b', 'Queue'), box('c', 'Worker'))
    const rebased = rebasedBoard(draft, base, server)
    expect(rebased.order).toEqual(['a', 'b', 'c'])
    expect(rebased.elements.a).toMatchObject({ text: 'Auth API' })
    expect(rebased.elements.c).toMatchObject({ text: 'Worker' })
  })

  it('should keep what the person added on top and what they took away gone', () => {
    const draft = board(box('a', 'API'), box('n', 'Note'))
    const server = board(box('a', 'API'), box('b', 'Queue v2'), box('c', 'Worker'))
    const rebased = rebasedBoard(draft, base, server)
    expect(rebased.order).toEqual(['a', 'c', 'n'])
    expect(rebased.elements.b).toBeUndefined()
  })

  it('should take the server board as it is when nothing was changed', () => {
    const server = board(box('a', 'API v2'))
    expect(rebasedBoard(base, base, server)).toEqual(server)
  })
})
