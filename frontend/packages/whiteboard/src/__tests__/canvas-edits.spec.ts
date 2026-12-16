import { describe, expect, it } from 'vitest'
import { applyCanvasEdits } from '../edits/apply-canvas-edits'
import { registerElements } from '../elements/register-elements'
import { EMPTY_BOARD } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { encloses } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'

registerElements()

const shape = (id: string, row: number, col: number, rest = {}) => ({ id, type: 'shape', text: id, row, col, ...rest })

describe("the agent's edits", () => {
  it('should put boxes in the same row level with each other and ones in later columns to the right', () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      { add: [shape('a', 0, 0), shape('b', 0, 1), shape('c', 1, 0), { id: 'r', type: 'arrow', from: 'a', to: 'b' }] },
    ])
    const [a, b, c] = ['a', 'b', 'c'].map((id) => board.elements[id]!) as [BoardElement, BoardElement, BoardElement]
    expect(a.y).toBe(b.y)
    expect(b.x).toBeGreaterThan(a.x + (a.w as number))
    expect(c.x).toBe(a.x)
    expect(c.y).toBeGreaterThan(a.y + (a.h as number))
    expect(board.elements.r).toMatchObject({ from: 'a', to: 'b' })
    expect(a).not.toHaveProperty('row')
  })

  it('should size a group round what it holds and keep it behind', () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      {
        add: [
          { id: 'g', type: 'container', title: 'Server' },
          shape('a', 0, 0, { in: 'g' }),
          shape('b', 0, 1, { in: 'g' }),
        ],
      },
    ])
    const group = boundsOfElement(board.elements.g!, board)!
    for (const id of ['a', 'b']) expect(encloses(group, boundsOfElement(board.elements[id]!, board)!)).toBe(true)
    expect(board.order[0]).toBe('g')
  })

  it('should put a note beside what it remarks on, and new cells below what is there', () => {
    const first = applyCanvasEdits(EMPTY_BOARD, [{ add: [shape('a', 0, 0)] }])
    const board = applyCanvasEdits(first, [
      { add: [{ id: 'n', type: 'note', text: 'why', about: 'a' }, shape('b', 0, 0)] },
    ])
    const [a, n, b] = ['a', 'n', 'b'].map((id) => board.elements[id]!) as [BoardElement, BoardElement, BoardElement]
    expect(n.x).toBeGreaterThan(a.x + (a.w as number))
    expect(n.y).toBe(a.y)
    expect(b.y).toBeGreaterThan(a.y + (a.h as number))
  })

  it('should change and take away by id, leaving arrows to what was taken where they were', () => {
    const first = applyCanvasEdits(EMPTY_BOARD, [
      { add: [shape('a', 0, 0), shape('b', 0, 1), { id: 'r', type: 'arrow', from: 'a', to: 'b' }] },
    ])
    const board = applyCanvasEdits(first, [{ change: [{ id: 'a', color: 'blue' }], remove: ['b'] }])
    expect(board.elements.a).toMatchObject({ color: 'blue' })
    expect(board.elements.b).toBeUndefined()
    expect(board.elements.r!.to).toBeUndefined()
  })

  it('should stack a title and a summary above the cells, in the order given', () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      {
        add: [
          { id: 't', type: 'text', text: 'Sign in', size: 'title' },
          { id: 's', type: 'text', text: 'How a person signs in.' },
          { id: 'g', type: 'container', title: 'Server' },
          shape('a', 0, 0, { in: 'g' }),
        ],
      },
    ])
    const [t, s, g, a] = ['t', 's', 'g', 'a'].map((id) => boundsOfElement(board.elements[id]!, board)!)
    expect(t!.x).toBe(a!.x)
    expect(s!.y).toBeGreaterThan(t!.y + t!.h)
    expect(g!.y).toBeGreaterThan(s!.y + s!.h)
    expect(g!.y - (s!.y + s!.h)).toBeLessThan(120)
  })

  it('should put a note about a box in a group outside the group, unless the note is in a group itself', () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      {
        add: [
          { id: 'g', type: 'container', title: 'Server' },
          shape('a', 0, 0, { in: 'g' }),
          { id: 'out', type: 'note', text: 'Why?', about: 'a' },
          { id: 'kept', type: 'note', text: 'How?', about: 'a', in: 'g' },
        ],
      },
    ])
    const [g, out, kept] = ['g', 'out', 'kept'].map((id) => boundsOfElement(board.elements[id]!, board)!)
    expect(out!.x).toBeGreaterThan(g!.x + g!.w)
    expect(encloses(g!, kept!)).toBe(true)
  })

  it('should move what a group holds when the agent moves the group', () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      { add: [{ id: 'g', type: 'container', title: 'Server' }, shape('a', 0, 0, { in: 'g' })] },
    ])
    const [g, a] = [board.elements.g!, board.elements.a!]
    const moved = applyCanvasEdits(board, [{ change: [{ id: 'g', x: g.x + 500, y: g.y }] }])
    expect(moved.elements.a!.x).toBe(a.x + 500)
  })

  it('should put a note about another new note beside that note once it has its place', () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      {
        add: [
          { id: 'n1', type: 'note', text: 'And?', about: 'n2' },
          { id: 'n2', type: 'note', text: 'Why?', about: 'a' },
          shape('a', 0, 0),
        ],
      },
    ])
    const [n1, n2] = ['n1', 'n2'].map((id) => boundsOfElement(board.elements[id]!, board)!)
    expect(n1!.x).toBeGreaterThan(n2!.x + n2!.w)
  })

  it('should bring what the agent names to the front and send what it names to the back, keeping the rest in order', () => {
    const drawn = applyCanvasEdits(EMPTY_BOARD, [{ add: [shape('a', 0, 0), shape('b', 0, 1), shape('c', 0, 2)] }])
    const board = applyCanvasEdits(drawn, [{ order: { front: ['a'], back: ['c'] } }])
    expect(board.order).toEqual(['c', 'b', 'a'])
  })

  it('should give a table the column widths the agent sets, and the usual width to the rest', () => {
    const board = applyCanvasEdits(EMPTY_BOARD, [
      { add: [{ id: 't', type: 'table', rows: [['Name', 'Role', 'Team']], widths: [240], x: 0, y: 0 }] },
    ])
    expect(board.elements.t).toMatchObject({ widths: [240] })
  })
})
