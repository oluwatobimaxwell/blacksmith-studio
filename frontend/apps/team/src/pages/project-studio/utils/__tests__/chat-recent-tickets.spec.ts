import { describe, expect, it } from 'vitest'
import { chatRecentTickets } from '../chat-recent-tickets'

const task = (id: string) => ({ id }) as never

describe('chatRecentTickets', () => {
  it('should keep only what is a ticket, worst first, three at most', () => {
    const needs = [
      { key: 'threats' },
      { key: 'a', task: task('a') },
      { key: 'env' },
      { key: 'b', task: task('b') },
      { key: 'c', task: task('c') },
      { key: 'd', task: task('d') },
    ]
    expect(chatRecentTickets(needs).map((need) => need.key)).toEqual(['a', 'b', 'c'])
  })
})
