import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { EMPTY_BOARD, type BoardDocument } from '@blacksmith/whiteboard'
import { CANVAS_DRAFT } from '../canvas-draft'

const board = {
  ...EMPTY_BOARD,
  elements: { a: { id: 'a', type: 'text', x: 0, y: 0 } },
  order: ['a'],
} as unknown as BoardDocument
const doc = (content: unknown) => ({ title: 'Plan', summary: null, content }) as unknown as ProjectDocument

describe('CANVAS_DRAFT', () => {
  it('should read its board, and an empty one for a new or old-format whiteboard', () => {
    expect(CANVAS_DRAFT.of(doc({ board }))).toEqual({ title: 'Plan', summary: '', board })
    expect(CANVAS_DRAFT.of(doc({})).board).toEqual(EMPTY_BOARD)
    expect(CANVAS_DRAFT.of(doc({ elements: [] })).board).toEqual(EMPTY_BOARD)
  })

  it('should open only drafts that hold a board', () => {
    expect(CANVAS_DRAFT.fits?.(CANVAS_DRAFT.of(doc({ board })))).toBe(true)
    expect(CANVAS_DRAFT.fits?.({ title: 'Plan', summary: '', elements: [], mermaid: null })).toBe(false)
  })

  it('should keep the agent board under the person unsaved title', () => {
    const base = CANVAS_DRAFT.of(doc({ board: EMPTY_BOARD }))
    const server = { ...base, board }
    const rebased = CANVAS_DRAFT.rebase?.({ ...base, title: 'Renamed' }, base, server)
    expect(rebased).toEqual({ title: 'Renamed', summary: '', board })
  })

  it('should tell a changed board by what it holds, and send it whole', () => {
    const saved = CANVAS_DRAFT.of(doc({ board }))
    expect(CANVAS_DRAFT.same(saved, { ...saved, board: JSON.parse(JSON.stringify(board)) })).toBe(true)
    expect(CANVAS_DRAFT.same(saved, { ...saved, board: EMPTY_BOARD })).toBe(false)
    expect(CANVAS_DRAFT.toSave(saved, undefined)).toEqual({ title: 'Plan', summary: '', content: { board } })
  })
})
