import { describe, expect, it } from 'vitest'
import { isChatUnstarted } from '../is-chat-unstarted'

describe('isChatUnstarted', () => {
  it('should be unstarted once loaded with nothing said, and not while loading or once something is', () => {
    expect(isChatUnstarted({ items: [], isLoading: false })).toBe(true)
    expect(isChatUnstarted({ items: [], isLoading: true })).toBe(false)
    expect(isChatUnstarted({ items: [{}], isLoading: false })).toBe(false)
  })
})
