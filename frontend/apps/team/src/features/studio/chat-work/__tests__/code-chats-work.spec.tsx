import { describe, expect, it, vi } from 'vitest'
import { codeChatsWork } from '../utils/code-chats-work'

const chat = (id: string, title: string, onOpen = vi.fn()) => ({
  id,
  title,
  startedAt: new Date().toISOString(),
  onOpen,
})

describe('codeChatsWork', () => {
  it('should list the code chats started from a plain chat, each opened in the studio', () => {
    const open = vi.fn()
    const area = codeChatsWork([chat('s1', 'Fix the login', open), chat('s2', 'New chat')])

    expect(area.summary).toBe('2 chats')
    expect(area.items.map((item) => item.label)).toEqual(['Fix the login', 'New chat'])
    area.items[0]!.open!()
    expect(open).toHaveBeenCalled()
  })
})
