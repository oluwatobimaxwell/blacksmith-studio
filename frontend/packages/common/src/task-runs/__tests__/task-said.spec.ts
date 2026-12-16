import { describe, expect, it } from 'vitest'
import type { Agent, Task } from '@blacksmith/api'
import type { ActiveRun } from '../../queries/tasks'
import { taskSaid } from '../task-said'

const task = { status: 'in_review' } as Task

describe('taskSaid', () => {
  it('should give the status while nobody is on it', () => {
    expect(taskSaid({ task, run: null, teammate: null })).toBe('In review')
  })

  it('should name the teammate and what their run is doing', () => {
    const run = { state: 'queued', sandboxState: '' } as ActiveRun
    const teammate = { name: 'Tunde Bakare' } as unknown as Agent

    expect(taskSaid({ task, run, teammate })).toBe('Tunde: Waiting to start')
  })

  it('should still say something when the teammate is unknown', () => {
    const run = { state: 'running', sandboxState: 'starting' } as ActiveRun

    expect(taskSaid({ task, run, teammate: null })).toBe('A teammate: Starting up')
  })
})
