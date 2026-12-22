import { describe, expect, it } from 'vitest'
import type { BoardFilterCounts } from '../../hooks'
import { boardFilterOptions } from '../board-filter-options'

const counts = (over: Partial<BoardFilterCounts> = {}): BoardFilterCounts => ({
  all: 6,
  yours: 0,
  review: 0,
  blocked: 0,
  ...over,
})

describe('boardFilterOptions', () => {
  it('should not offer filters that would select nothing', () => {
    expect(boardFilterOptions(counts(), 'all').map((each) => each.value)).toEqual(['all'])
  })

  it('should offer a filter once the board earns it, with its count', () => {
    expect(boardFilterOptions(counts({ blocked: 2 }), 'all')).toContainEqual({
      value: 'blocked',
      label: 'Blocked 2',
      short: 'Blocked',
    })
  })

  it('should keep the picked filter even when it empties out', () => {
    expect(boardFilterOptions(counts(), 'blocked').map((each) => each.value)).toEqual(['all', 'blocked'])
  })
})
