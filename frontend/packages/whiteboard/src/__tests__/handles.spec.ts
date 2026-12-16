import { describe, expect, it } from 'vitest'
import { handleAt, resizedBox } from '../selection/handles'

describe('handles', () => {
  const box = { x: 0, y: 0, w: 100, h: 50 }

  it('should find the handle under a point within reach', () => {
    expect(handleAt(box, { x: 102, y: 48 }, 4)).toBe('se')
    expect(handleAt(box, { x: 50, y: 25 }, 4)).toBeNull()
  })

  it('should move only the sides a handle moves, never past each other', () => {
    expect(resizedBox(box, 'e', { x: 160, y: 999 })).toEqual({ x: 0, y: 0, w: 160, h: 50 })
    expect(resizedBox(box, 'nw', { x: 500, y: 500 })).toEqual({ x: 99, y: 49, w: 1, h: 1 })
  })
})
