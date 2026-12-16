import { describe, expect, it } from 'vitest'
import { matchSegments } from '../utils/match-segments'

const marked = (text: string, query: string, flags = { matchCase: false, regex: false }) =>
  matchSegments(text, query, flags)
    .filter((each) => each.isMatch)
    .map((each) => each.text)

describe('matchSegments', () => {
  it('should mark every place the text was found, in any case', () => {
    expect(marked('Page size, page_size', 'page')).toEqual(['Page', 'page'])
  })

  it('should mark only the same case when asked to', () => {
    expect(marked('Page size, page_size', 'page', { matchCase: true, regex: false })).toEqual(['page'])
  })

  it('should read the search as written, not as a pattern, unless asked', () => {
    expect(marked('a.b axb', 'a.b')).toEqual(['a.b'])
    expect(marked('a.b axb', 'a.b', { matchCase: false, regex: true })).toEqual(['a.b', 'axb'])
  })

  it('should leave the line whole for a pattern the browser cannot read', () => {
    expect(matchSegments('x(y', '(', { matchCase: false, regex: true })).toEqual([{ text: 'x(y', isMatch: false }])
  })
})
