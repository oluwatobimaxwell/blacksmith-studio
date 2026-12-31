import { describe, expect, it } from 'vitest'
import type { SessionTicket } from '@blacksmith/api'
import { sessionBranch } from '../../../utils/studio-branch'
import { branchChoices, branchKey } from '../branch-choices'
import { ticketBranches } from '../ticket-branches'

const ticket = (code: string, pr: number, branch: string) =>
  ({ id: code, task_id: `task-${code}`, code, pr_number: pr, pr_branch: branch }) as SessionTicket

const own = sessionBranch('p1', {
  id: 's1',
  branch: 'agent/abc',
  github_pr_number: 29,
  base_branch: '',
  apps: [],
} as never)

describe('branchChoices', () => {
  it("should list the chat's own branch first, then each of its tickets' own, read through that ticket", () => {
    const branches = ticketBranches('agent/abc', 'acme/app', [
      ticket('S1-002', 30, 'agent/abc-s1-002'),
      ticket('S1-003', 31, 'agent/abc-s1-003'),
    ])

    const choices = branchChoices(own, branches)

    expect(choices.map((choice) => choice.name)).toEqual(['agent/abc', 'agent/abc-s1-002', 'agent/abc-s1-003'])
    expect(choices[0]?.work).toBe(own)
    expect(choices[1]?.work).toMatchObject({
      target: { kind: 'task', taskId: 'task-S1-002' },
      branch: 'agent/abc-s1-002',
      hasPr: true,
      prNumber: 30,
    })
  })

  it("should offer only the chat's own when its tickets went out on it", () => {
    expect(
      branchChoices(own, ticketBranches('agent/abc', 'acme/app', [ticket('S1-001', 29, 'agent/abc')])),
    ).toHaveLength(1)
  })
})

describe('branchKey', () => {
  it("should keep the chat's own branch as none picked", () => {
    expect(branchKey('agent/abc', 'agent/abc')).toBe('')
    expect(branchKey('agent/abc-s1-002', 'agent/abc')).toBe('agent/abc-s1-002')
  })
})
