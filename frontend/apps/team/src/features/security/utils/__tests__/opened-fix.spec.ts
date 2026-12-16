import { describe, expect, it } from 'vitest'
import type { FixGroup } from '../fix-groups'
import { openedFix } from '../opened-fix'

const fix = (key: string, ids: string[] = []) => ({ key, findings: ids.map((id) => ({ id })) }) as FixGroup

describe('openedFix', () => {
  it('should find the fix in the tab first, with that tab', () => {
    expect(openedFix([fix('a')], [fix('a')], 'muted', 'a')).toEqual({ group: fix('a'), tab: 'muted' })
  })

  it('should find a fix left to fix from another tab, as one opened from the chat is', () => {
    expect(openedFix([], [fix('b')], 'fixed', 'b')).toEqual({ group: fix('b'), tab: 'open' })
  })

  it('should find a fix by one of its findings, as a threat sent in the chat names it', () => {
    expect(openedFix([], [fix('lock|xlsx', ['f-1', 'f-2'])], 'open', 'f-2')?.group.key).toBe('lock|xlsx')
  })

  it('should open nothing with no key, or a fix that is gone', () => {
    expect(openedFix([fix('a')], [fix('a')], 'open', '')).toBeNull()
    expect(openedFix([], [], 'open', 'a')).toBeNull()
  })
})
