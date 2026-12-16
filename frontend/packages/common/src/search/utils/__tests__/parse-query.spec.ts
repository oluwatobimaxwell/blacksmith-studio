/**
 * The query grammar.
 *
 * Operators have to come out of the text cleanly — a leftover `in:`
 * in the query string reaches the ranker as a search term and quietly
 * poisons the results it was supposed to narrow.
 */
import { describe, expect, it } from 'vitest'
import { lastChip, parseQuery, removeChip } from '../parse-query'

describe('parseQuery', () => {
  it('should leave a plain query untouched', () => {
    const parsed = parseQuery('session keeps dropping')

    expect(parsed.text).toBe('session keeps dropping')
    expect(parsed.chips).toHaveLength(0)
    expect(parsed.filters.families).toEqual([])
  })

  it('should lift a kind operator out of the text', () => {
    const parsed = parseQuery('auth in:docs')

    expect(parsed.text).toBe('auth')
    // `in:docs` narrows to the family the kind belongs to — the
    // endpoint filters by family, and a chip promising more would
    // quietly return more than it said.
    expect(parsed.filters.families).toEqual(['knowledge'])
    expect(parsed.chips[0]?.label).toBe('Docs')
  })

  it('should accept a family as well as a kind', () => {
    const parsed = parseQuery('in:people priya')

    expect(parsed.text).toBe('priya')
    expect(parsed.filters.families).toEqual(['people'])
  })

  it('should read a recency window', () => {
    const parsed = parseQuery('since:7d retro')

    expect(parsed.filters.window).toBe('7d')
    expect(parsed.chips[0]?.label).toBe('Last 7 days')
  })

  it('should keep an unrecognised operator as searchable text', () => {
    const parsed = parseQuery('in:banana auth')

    expect(parsed.text).toBe('in:banana auth')
    expect(parsed.chips).toHaveLength(0)
  })

  it('should combine several operators with the remaining words', () => {
    const parsed = parseQuery('in:tasks since:24h token refresh')

    expect(parsed.text).toBe('token refresh')
    expect(parsed.filters.families).toEqual(['work'])
    expect(parsed.filters.window).toBe('24h')
    expect(parsed.chips).toHaveLength(2)
  })
})

describe('removeChip', () => {
  it('should drop only the operator it was given', () => {
    const parsed = parseQuery('in:docs since:7d auth')
    const chip = parsed.chips[0]!

    expect(removeChip('in:docs since:7d auth', chip)).toBe('since:7d auth')
  })
})

describe('lastChip', () => {
  it('should return null when nothing was parsed', () => {
    expect(lastChip([])).toBeNull()
  })

  it('should return the trailing operator', () => {
    const parsed = parseQuery('in:docs since:7d')

    expect(lastChip(parsed.chips)?.raw).toBe('since:7d')
  })
})
