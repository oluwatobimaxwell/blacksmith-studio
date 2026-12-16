import { describe, expect, it, vi } from 'vitest'
import type { PrStatus } from '@blacksmith/api'
import { gitActions } from '../utils/git-actions'

const handlers = { merge: vi.fn(), bringUpToDate: vi.fn(), refresh: vi.fn(), openOnGitHub: vi.fn() }
const pr = (over: Partial<PrStatus> = {}) =>
  ({
    status: 'open',
    mergeable_state: 'clean',
    base_ref: 'main',
    pr_number: 7,
    checks: [],
    ...over,
  }) as unknown as PrStatus
const reasons = (status: PrStatus | null) =>
  Object.fromEntries(
    gitActions({ status, teammateName: 'Maya', handlers }).map((each) => [each.key, each.disabledReason ?? null]),
  )

describe('gitActions', () => {
  it('should offer nothing to run before there is a pull request', () => {
    expect(Object.values(reasons(null)).every((reason) => reason === 'No pull request yet')).toBe(true)
  })

  it('should let a clean pull request merge, which closes the ticket', () => {
    expect(reasons(pr())['git:merge']).toBeNull()
  })

  it('should send conflicts to be fixed before anything merges', () => {
    const conflicted = reasons(pr({ mergeable_state: 'dirty' }))

    expect(conflicted['git:merge']).toBe('Fix the conflicts first')
    expect(conflicted['git:update-branch']).toBeNull()
  })

  it('should not merge while a check failed, though GitHub would', () => {
    const failing = reasons(
      pr({ mergeable_state: 'unstable', checks: [{ name: 'lint', result: 'failed' }] as PrStatus['checks'] }),
    )

    expect(failing['git:merge']).toBe('Every CI check has to pass first')
  })

  it('should leave fixing the checks to the skill', () => {
    expect(reasons(pr())).not.toHaveProperty('git:fix-checks')
  })
})
