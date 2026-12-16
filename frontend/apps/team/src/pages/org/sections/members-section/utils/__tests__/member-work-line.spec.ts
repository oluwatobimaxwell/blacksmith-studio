import { describe, expect, it } from 'vitest'
import type { MemberWorkRow } from '@blacksmith/api'
import { memberWorkLine } from '../member-work-line'

const LABELS = { backend: 'Backend', design: 'Design', qa: 'QA' }
const on = (...projects: [string, string][]) =>
  ({
    projects: projects.map(([name, discipline], index) => ({ id: `p${index}`, name, discipline })),
  }) as unknown as MemberWorkRow

describe('memberWorkLine', () => {
  it('should say what they do once, then where', () => {
    expect(memberWorkLine(on(['Ledger', 'backend'], ['Portal', 'backend']), LABELS)).toBe('Backend · Ledger, Portal')
  })

  it('should count the disciplines past the first two', () => {
    expect(memberWorkLine(on(['A', 'backend'], ['B', 'design'], ['C', 'qa']), LABELS)).toBe(
      'Backend, Design +1 · A, B +1',
    )
  })

  it('should leave out a discipline nobody knows, and say nothing when they are on no project', () => {
    expect(memberWorkLine(on(['Ledger', '']), LABELS)).toBe('Ledger')
    expect(memberWorkLine(on(), LABELS)).toBe('')
  })
})
