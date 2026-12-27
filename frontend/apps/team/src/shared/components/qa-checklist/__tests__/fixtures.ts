import { vi } from 'vitest'
import type { QaCase, QaCaseMark, QaCaseRecord, UserBrief } from '@blacksmith/api'
import type { QaCaseActions } from '../hooks/use-qa-case-actions'
import type { TaskQaChecklist } from '../hooks/use-task-qa-checklist'

export const TOBI: UserBrief = { id: 7, name: 'Tobi Sholanke', initials: 'TS', avatar_url: '' }

export const qaCase = (id: string, over: Partial<QaCase> = {}) =>
  ({
    id,
    title: `Case ${id}`,
    kind: 'ticket',
    where: '/intake',
    expected: 'It works.',
    steps: '1. Try it.',
    why: '',
    grounds: [],
    ticket_code: null,
    result: 'untested',
    note: '',
    evidence: [],
    marks: [],
    source: 'agent',
    added_by: null,
    marked_by: null,
    marked_by_agent_slug: '',
    marked_at: null,
    ...over,
  }) as QaCase

export const qaRecord = (id: string, over: Partial<QaCaseRecord> = {}) =>
  ({ ...qaCase(id), previous: null, next: null, position: 1, total: 1, can_mark: true, ...over }) as QaCaseRecord

export const qaMark = (id: string, over: Partial<QaCaseMark> = {}) =>
  ({
    id,
    result: 'passed',
    note: '',
    marked_by: TOBI,
    marked_by_agent_slug: '',
    cleared_by_round: false,
    evidence: [],
    created_at: new Date().toISOString(),
    ...over,
  }) as QaCaseMark

export function checklist(over: Partial<TaskQaChecklist> = {}): TaskQaChecklist {
  return {
    cases: [qaCase('a', { result: 'passed' }), qaCase('b')],
    progress: { total: 2, passed: 1, failed: 0, left: 1 },
    canMark: true,
    gates: true,
    ...over,
  }
}

/** Marking and dropping evidence, as spies, for a spec that mocks the actions hook. */
export function qaActions(): QaCaseActions {
  return {
    isMarking: false,
    pass: vi.fn(),
    clear: vi.fn(),
    markWith: vi.fn(),
    isDropping: false,
    dropEvidence: vi.fn(),
  }
}
