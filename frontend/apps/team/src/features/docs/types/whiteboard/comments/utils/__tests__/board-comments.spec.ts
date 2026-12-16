import { describe, expect, it } from 'vitest'
import type { ArtifactThread } from '@blacksmith/api'
import type { BoardHandle } from '@blacksmith/whiteboard'
import { boardAnchor } from '../board-anchor'
import { commentTarget } from '../comment-target'
import { threadPoint } from '../thread-point'

/** A board with one element, `api`, under (20, 20) and pinned at its top right, for the comment helpers to read. */
const board = {
  elementAt: (point: { x: number; y: number }) =>
    point.x < 100 && point.y < 50 ? { id: 'api', label: 'Upload API' } : null,
  pinOf: (id: string) => (id === 'api' ? { x: 100, y: 0 } : null),
} as unknown as BoardHandle

const at = (anchor: Record<string, unknown>) => ({ anchor }) as unknown as ArtifactThread

describe('board comments', () => {
  it('should point a comment on an element at it, named by its words', () => {
    expect(commentTarget(board, { x: 20, y: 20 })).toEqual({ anchor: { element_id: 'api' }, quote: 'Upload API' })
  })

  it('should point a comment on empty board at its spot', () => {
    expect(commentTarget(board, { x: 400.4, y: -12.6 })).toEqual({
      anchor: { x: 400, y: -13 },
      quote: 'A spot on the board at (400, -13)',
    })
  })

  it('should pin an element thread to its element and lose it once the element is gone', () => {
    expect(threadPoint(at({ element_id: 'api' }), board)).toEqual({ x: 100, y: 0 })
    expect(threadPoint(at({ element_id: 'gone' }), board)).toBeNull()
    expect(threadPoint(at({ x: 3, y: 4 }), board)).toEqual({ x: 3, y: 4 })
  })

  it('should read an anchor and refuse one it cannot place', () => {
    expect(boardAnchor({ element_id: 'api' })).toEqual({ elementId: 'api' })
    expect(boardAnchor({ x: 1, y: 2 })).toEqual({ x: 1, y: 2 })
    expect(boardAnchor({ block_id: 'b' })).toBeNull()
  })
})
