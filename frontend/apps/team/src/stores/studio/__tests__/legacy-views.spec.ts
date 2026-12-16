import { afterEach, describe, expect, it } from 'vitest'
import { takeLegacyViews } from '../legacy-views'

afterEach(() => localStorage.clear())

describe('takeLegacyViews', () => {
  it('should carry over the views kept one key a chat, taking those keys out', () => {
    localStorage.setItem('studio:view:s1', JSON.stringify({ view: 'code', query: 'tabs=code&file=a.py' }))
    localStorage.setItem('studio:s1', '"A draft"')

    expect(takeLegacyViews()).toEqual({ s1: { page: 'code', tabs: ['code'], file: 'a.py' } })
    expect(localStorage.getItem('studio:view:s1')).toBeNull()
    expect(localStorage.getItem('studio:s1')).toBe('"A draft"')
  })

  it('should look for none once the studio store has kept something', () => {
    localStorage.setItem('studio:views', '{"state":{"views":{},"chats":""},"version":1}')
    localStorage.setItem('studio:view:s9', JSON.stringify({ view: 'code', query: '' }))

    expect(takeLegacyViews()).toEqual({})
    expect(localStorage.getItem('studio:view:s9')).not.toBeNull()
  })
})
