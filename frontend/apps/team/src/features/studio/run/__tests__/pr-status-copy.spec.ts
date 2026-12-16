import { describe, expect, it } from 'vitest'
import type { PrStatus } from '@blacksmith/api'
import { mergeAction, mergeableCopy } from '../utils/pr-status-copy'

const status = (over: Partial<PrStatus> = {}) =>
  ({
    pr_number: 4,
    status: 'open',
    mergeable_state: 'clean',
    head_sha: '',
    base_ref: 'main',
    checks: [],
    checked_at: null,
    ...over,
  }) as PrStatus

describe('mergeAction', () => {
  it('should offer the merge, which closes the ticket, once GitHub can merge it', () => {
    expect(mergeAction(status())).toBe('merge')
  })

  it('should offer to fix conflicts or catch up first', () => {
    expect(mergeAction(status({ mergeable_state: 'dirty' }))).toBe('conflicts')
    expect(mergeAction(status({ mergeable_state: 'behind' }))).toBe('behind')
  })

  it('should hold the merge while a check failed or is still running, though GitHub would merge it', () => {
    const failed = [{ name: 'lint', result: 'failed' }] as PrStatus['checks']
    const running = [{ name: 'tests', result: 'running' }] as PrStatus['checks']

    expect(mergeAction(status({ mergeable_state: 'unstable', checks: failed }))).toBe('checks')
    expect(mergeAction(status({ checks: running }))).toBe('checks')
    expect(mergeableCopy(status({ mergeable_state: 'unstable', checks: failed }))?.text).toBe('1 check failed')
    expect(mergeableCopy(status({ checks: running }))?.text).toBe('1 check running')
  })

  it('should say a conflict before the failing checks, as bringing it up to date comes first', () => {
    const failed = [{ name: 'lint', result: 'failed' }] as PrStatus['checks']

    expect(mergeAction(status({ mergeable_state: 'dirty', checks: failed }))).toBe('conflicts')
    expect(mergeableCopy(status({ mergeable_state: 'dirty', checks: failed }))?.text).toBe(
      'Has conflicts with the base branch',
    )
  })

  it('should offer nothing once it is merged', () => {
    expect(mergeAction(status({ status: 'merged' }))).toBeNull()
  })
})

describe('mergeableCopy', () => {
  it('should call a pull request with passing checks that GitHub can merge ready to merge', () => {
    expect(mergeableCopy(status())?.text).toBe('Ready to merge')
  })
})
