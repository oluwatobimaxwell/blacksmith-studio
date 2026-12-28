import { describe, expect, it } from 'vitest'
import { rowOverflow } from './utils'

describe('rowOverflow', () => {
  it('should show every file when they fit', () => {
    expect(rowOverflow(3, 4)).toEqual({ shown: 3, more: 0 })
  })

  it('should let the last thumbnail stand for itself and the rest', () => {
    expect(rowOverflow(5, 4)).toEqual({ shown: 4, more: 2 })
  })
})
