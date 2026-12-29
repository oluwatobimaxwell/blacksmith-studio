import { describe, expect, it } from 'vitest'
import { KEPT_CHATS, keptViews } from '../kept-views'

describe('keptViews', () => {
  it('should keep where each chat was, not what was being done there, and leave out a chat with nothing kept', () => {
    const views = {
      s1: { page: 'code', tabs: ['code'], file: 'a.py', query: 'limit', step: 'work:a', focusSearch: true },
      s2: { step: 'work:b', ticket: 't-1' },
    }

    expect(keptViews(views)).toEqual({ s1: { page: 'code', tabs: ['code'], file: 'a.py' } })
  })
})

describe('keptViews, many chats', () => {
  it('should keep only the chats changed last', () => {
    const views = Object.fromEntries(
      Array.from({ length: KEPT_CHATS + 5 }, (_, at) => [`chat-${at}`, { page: 'code' }]),
    )

    const kept = Object.keys(keptViews(views))

    expect(kept).toHaveLength(KEPT_CHATS)
    expect(kept[0]).toBe('chat-5')
    expect(kept[KEPT_CHATS - 1]).toBe(`chat-${KEPT_CHATS + 4}`)
  })
})
