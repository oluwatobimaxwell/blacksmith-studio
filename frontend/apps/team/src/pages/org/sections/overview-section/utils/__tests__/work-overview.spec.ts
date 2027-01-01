import { describe, expect, it } from 'vitest'
import type { WorkSprint } from '@blacksmith/api'
import { projectWorkLine } from '@/shared/utils/project-work-line'

function sprint(overrides: Partial<WorkSprint> = {}): WorkSprint {
  return {
    id: 's1',
    name: 'Sprint 1',
    number: 1,
    end_date: null,
    health: 'on_track',
    tasks_done: 0,
    tasks_total: 0,
    ...overrides,
  } as WorkSprint
}

describe('projectWorkLine', () => {
  it('should say when the sprint ends', () => {
    expect(projectWorkLine(sprint({ number: 4, end_date: '2026-11-28' }), new Date('2026-11-25'))).toBe(
      'Sprint 4 · ends in 3 days',
    )
  })

  it('should say when no sprint is running', () => {
    expect(projectWorkLine(null)).toBe('No sprint running')
  })
})
