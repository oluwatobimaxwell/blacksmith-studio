import type { DevelopmentPlan } from '@blacksmith/api'
import { PROJECT_ID } from './projects'

export const PLAN_ID = 'plan-uuid-1'

export function buildPlan(overrides: Partial<DevelopmentPlan> = {}): DevelopmentPlan {
  return {
    id: PLAN_ID,
    interview: 'interview-uuid-1',
    user: 1,
    project: PROJECT_ID,
    starting_level: 'L2',
    calibration_text: 'You ship small features cleanly.',
    expected_arc_text: 'In six weeks, expect to own a small service end to end.',
    focus_areas: [
      {
        competency_code: 'C2',
        name: 'System design',
        rationale: 'Sketch first.',
      },
      {
        competency_code: 'C3',
        name: 'Production sense',
        rationale: 'Watch prod.',
      },
    ],
    status: 'draft',
    version: 1,
    accepted_at: null,
    expires_at: '2026-05-15T00:00:00Z',
    created_at: '2026-05-13T00:00:00Z',
    updated_at: '2026-05-13T00:00:00Z',
    ...overrides,
  } as DevelopmentPlan
}
