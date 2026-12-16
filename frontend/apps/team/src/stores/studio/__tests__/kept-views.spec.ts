import { describe, expect, it } from 'vitest'
import { keptViews } from '../kept-views'

describe('keptViews', () => {
  it('should keep where each chat was, not what was being done there, and leave out a chat with nothing kept', () => {
    const views = {
      s1: { page: 'code', tabs: ['code'], file: 'a.py', query: 'limit', step: 'work:a', focusSearch: true },
      s2: { step: 'work:b', ticket: 't-1' },
    }

    expect(keptViews(views)).toEqual({ s1: { page: 'code', tabs: ['code'], file: 'a.py' } })
  })
})
