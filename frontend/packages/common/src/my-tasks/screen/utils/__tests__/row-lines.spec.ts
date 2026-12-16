import { describe, expect, it } from 'vitest'
import type { Sprint, Task } from '@blacksmith/api'
import type { ActiveRun } from '../../../../queries/tasks'
import type { MyTaskListRow } from '../../hooks'
import { activityLine, sprintLine } from '../row-lines'

const row = (task: Partial<Task>, run: Partial<ActiveRun> | null = null): MyTaskListRow => ({
  task: { status: 'todo', completed_at: null, ...task } as Task,
  run: run as ActiveRun | null,
  teammate: null,
  sprint: null,
})

describe('sprintLine', () => {
  it('should say which sprint it is in words, not as a status', () => {
    expect(sprintLine({ name: 'Sprint 04', status: 'planned' } as Sprint)).toBe('Sprint 04 (upcoming sprint)')
    expect(sprintLine(null)).toBeNull()
  })
})

describe('activityLine', () => {
  it('should say nothing when the status already says it all', () => {
    expect(activityLine(row({ status: 'todo' }))).toBeNull()
  })

  it('should say who is on it while a teammate works', () => {
    expect(activityLine(row({}, { state: 'running', sandboxState: 'ready' }))).toBe('A teammate: Working on the ticket')
  })

  it('should say when finished work was finished', () => {
    expect(activityLine(row({ status: 'done', completed_at: new Date().toISOString() }))).toMatch(/^Finished /)
  })
})
