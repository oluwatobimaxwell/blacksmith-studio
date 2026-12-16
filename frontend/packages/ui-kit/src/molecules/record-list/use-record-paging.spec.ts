/**
 * The arithmetic behind the window. Held here rather than through the
 * rendered list because the edges — an empty list, a page that no
 * longer exists — are cheaper to state than to stage.
 */
import { describe, expect, it } from 'vitest'
import { pageCountFor, pageSlice } from './use-record-paging'

describe('pageCountFor', () => {
  it('should give an empty list one page to be on', () => {
    expect(pageCountFor(0, 10)).toBe(1)
  })

  it('should count a partial last page', () => {
    expect(pageCountFor(21, 10)).toBe(3)
  })

  it('should treat no page size as one page', () => {
    expect(pageCountFor(50, 0)).toBe(1)
  })
})

describe('pageSlice', () => {
  const items = Array.from({ length: 7 }, (_, i) => i + 1)

  it('should cut the page asked for', () => {
    expect(pageSlice(items, 2, 3)).toEqual([4, 5, 6])
  })

  it('should end the last page early rather than pad it', () => {
    expect(pageSlice(items, 3, 3)).toEqual([7])
  })

  it('should clamp a page beyond the end back to the last one', () => {
    expect(pageSlice(items, 99, 3)).toEqual([7])
  })

  it('should clamp a page below the first one', () => {
    expect(pageSlice(items, 0, 3)).toEqual([1, 2, 3])
  })
})
