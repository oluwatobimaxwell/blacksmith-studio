import { describe, expect, it } from 'vitest'
import type { SessionTicket } from '@blacksmith/api'
import { asksWhereToWork } from '../utils/asks-where-to-work'

const ticket = { key: 't2', id: 't2', code: 'S2-002', title: 'Fix the sprint editor' }
const worked = (taskId: string) =>
  ({
    id: `st-${taskId}`,
    task_id: taskId,
    code: 'S2-001',
    title: '',
    status: 'in_progress',
    added_at: '',
  }) as SessionTicket

describe('asksWhereToWork', () => {
  it('should take a ticket without asking in a chat that works none yet', () => {
    expect(asksWhereToWork(ticket, [])).toBe(false)
  })

  it('should carry on without asking in a chat already working the same ticket', () => {
    expect(asksWhereToWork(ticket, [worked('t1'), worked('t2')])).toBe(false)
  })

  it('should ask in a chat working another ticket', () => {
    expect(asksWhereToWork(ticket, [worked('t1')])).toBe(true)
  })
})
