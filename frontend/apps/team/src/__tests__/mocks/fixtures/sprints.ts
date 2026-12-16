import type { Sprint } from '@blacksmith/api'
import { PROJECT_ID } from './projects'

export const SPRINT_ID = 'sprint-uuid-5'

/** An active sprint mid-flight. Only the fields the home reads are
 *  meaningful; the rest satisfy the type. */
export function buildSprint(overrides: Partial<Sprint> = {}): Sprint {
  return {
    id: SPRINT_ID,
    project: PROJECT_ID,
    number: 5,
    code: 'S5',
    name: 'Payments',
    goal: 'Take a card end to end.',
    level: 3,
    status: 'active',
    start_date: '2026-08-24',
    end_date: '2026-09-07',
    started_at: '2026-08-24T09:00:00Z',
    completed_at: null,
    archived_at: null,
    created_by_user: null,
    is_overdue: false,
    brief: '',
    brief_set_by_agent: '',
    brief_set_at: null,
    em_note: '',
    em_note_set_by_agent: '',
    em_note_set_at: null,
    focus_competency_slug: '',
    focus_set_by_agent: '',
    focus_set_at: null,
    created_at: '2026-08-20T00:00:00Z',
    updated_at: '2026-08-24T00:00:00Z',
    members: [],
    task_counts: {
      total: 12,
      draft: 0,
      todo: 6,
      in_progress: 3,
      in_review: 2,
      walkthrough: 0,
      blocked: 1,
      completed: 0,
      cancelled: 0,
    },
    ...overrides,
  } as Sprint
}
