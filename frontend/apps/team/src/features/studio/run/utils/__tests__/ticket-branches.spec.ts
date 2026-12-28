import { describe, expect, it } from 'vitest'
import type { SessionTicket } from '@blacksmith/api'
import { ticketBranches } from '../ticket-branches'

const ticket = (code: string, pr: number | null, branch: string | null = null) =>
  ({ id: code, task_id: code, code, pr_number: pr, pr_branch: branch }) as SessionTicket

describe('ticketBranches', () => {
  it("should put a ticket's own pull request under the branch it is opened from", () => {
    const { own, others } = ticketBranches('agent/abc', 'acme/app', [
      ticket('S1-001', 16, 'agent/abc'),
      ticket('S1-002', 17, 'S1-002-logout'),
      ticket('S1-003', 18, 'S1-002-logout'),
      ticket('S1-004', null),
    ])

    expect(own.map((each) => each.code)).toEqual(['S1-001'])
    expect(others).toEqual([
      {
        branch: { name: 'S1-002-logout', url: 'https://github.com/acme/app/tree/S1-002-logout' },
        tickets: [expect.objectContaining({ code: 'S1-002' }), expect.objectContaining({ code: 'S1-003' })],
      },
    ])
  })

  it("should put a pull request whose branch is unknown on the chat's own", () => {
    expect(ticketBranches('agent/abc', undefined, [ticket('S1-001', 16)]).own).toHaveLength(1)
  })
})
