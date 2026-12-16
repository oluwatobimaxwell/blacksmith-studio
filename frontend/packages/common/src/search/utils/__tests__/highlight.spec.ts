/**
 * Emphasis follows the terms the ranker reports, never the query. On
 * a semantic hit the two disagree completely, and highlighting the
 * query there would underline words the ranker never looked at.
 */
import { describe, expect, it } from 'vitest'
import { focusSnippet, segmentMatches } from '../highlight'

describe('segmentMatches', () => {
  it('should return one plain segment when nothing matched', () => {
    const segments = segmentMatches('the socket reconnects', undefined)

    expect(segments).toEqual([{ text: 'the socket reconnects', isMatch: false }])
  })

  it('should mark only the reported terms', () => {
    const segments = segmentMatches('the socket reconnects', ['socket'])

    expect(segments.filter((part) => part.isMatch)).toEqual([{ text: 'socket', isMatch: true }])
  })

  it('should match regardless of case', () => {
    const segments = segmentMatches('Session expiry', ['session'])

    expect(segments[0]).toEqual({ text: 'Session', isMatch: true })
  })

  it('should ignore single characters, which would stripe the whole line', () => {
    const segments = segmentMatches('a socket', ['a'])

    expect(segments).toEqual([{ text: 'a socket', isMatch: false }])
  })
})

describe('focusSnippet', () => {
  it('should leave an early match where it is', () => {
    expect(focusSnippet('socket reconnects late', ['socket'])).toBe('socket reconnects late')
  })

  it('should recentre on a match buried past the visible window', () => {
    const text = `${'padding word '.repeat(20)}socket reconnects`

    const focused = focusSnippet(text, ['socket'], 40)

    expect(focused.startsWith('…')).toBe(true)
    expect(focused).toContain('socket reconnects')
  })
})
