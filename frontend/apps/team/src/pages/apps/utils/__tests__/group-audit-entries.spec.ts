import { describe, expect, it } from 'vitest'
import type { AppAuditEntry } from '@blacksmith/api'
import { groupAuditEntries } from '../audit/group-audit-entries'

function event(id: string, minute: number, overrides: Partial<AppAuditEntry> = {}): AppAuditEntry {
  return {
    id,
    created_at: `2026-12-19T10:${String(minute).padStart(2, '0')}:00Z`,
    action: 'api_call',
    outcome: 'done',
    target: 'GET tickets/',
    details: { count: 74 },
    version: '0.2.1',
    user: 'Ada',
    project: 'Studio',
    ...overrides,
  }
}

function ids(entries: AppAuditEntry[]) {
  return groupAuditEntries(entries).map(({ first, repeated }) => [first.id, ...repeated.map(({ id }) => id)])
}

describe('groupAuditEntries', () => {
  it('should group adjacent successful reads without dropping individual events', () => {
    expect(ids([event('a', 30), event('b', 29), event('c', 25)])).toEqual([['a', 'b', 'c']])
  })

  it('should keep permission changes and refused reads visible', () => {
    expect(
      ids([
        event('a', 30),
        event('b', 29),
        event('change', 28, { action: 'permissions_changed', target: '' }),
        event('refused', 27, { outcome: 'refused' }),
        event('c', 26),
        event('d', 25),
      ]),
    ).toEqual([['a', 'b'], ['change'], ['refused'], ['c', 'd']])
  })

  it.each([{ target: 'GET artifacts/' }, { project: 'Other' }, { user: 'Grace' }, { version: '0.2.0' }])(
    'should split reads when their context changes (%o)',
    (different) => {
      expect(ids([event('a', 30), event('b', 29, different)])).toEqual([['a'], ['b']])
    },
  )

  it('should separate distant reads and never collapse writes', () => {
    const write = { target: 'PATCH tickets/123/' }
    expect(ids([event('a', 30), event('b', 19), event('c', 18, write), event('d', 17, write)])).toEqual([
      ['a'],
      ['b'],
      ['c'],
      ['d'],
    ])
  })

  it('should bound the size of one group during a burst of reads', () => {
    const entries = Array.from({ length: 42 }, (_, index) => event(String(index), 30))
    expect(ids(entries).map((group) => group.length)).toEqual([20, 20, 2])
  })
})
