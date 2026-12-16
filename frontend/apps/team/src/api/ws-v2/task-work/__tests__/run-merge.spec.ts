import { describe, expect, it } from 'vitest'
import type { TaskRun } from '@blacksmith/api'
import { withRun, withStep } from '../utils/run-merge'

const run = (id: string, over: Partial<TaskRun> = {}) =>
  ({ id, state: 'running', created_at: `2026-09-26T10:0${id}:00Z`, steps: [], ...over }) as unknown as TaskRun

describe('withRun', () => {
  it('should add a run the cache has not seen, in the order runs started', () => {
    expect(withRun([run('1'), run('3')], run('2')).map((each) => each.id)).toEqual(['1', '2', '3'])
  })

  it('should replace the cached copy of a run the socket moved', () => {
    const [moved] = withRun([run('1')], run('1', { state: 'succeeded' }))

    expect(moved?.state).toBe('succeeded')
  })

  it('should not let a late copy take a finished run back', () => {
    const [held] = withRun([run('1', { state: 'succeeded' })], run('1', { state: 'running' }))

    expect(held?.state).toBe('succeeded')
  })

  it('should start a cache that held nothing', () => {
    expect(withRun(undefined, run('1'))).toHaveLength(1)
  })
})

describe('withStep', () => {
  it('should add the step to its own run', () => {
    const [held] = withStep([run('1')], '1', { seq: 1, line: 'Reading the brief' }) ?? []

    expect(held?.steps).toEqual([{ seq: 1, line: 'Reading the brief', kind: 'step', at: null, ref: '' }])
  })

  it('should leave the cache alone for a run it does not hold yet', () => {
    const held = [run('1')]

    expect(withStep(held, '9', { seq: 1, line: 'Reading the brief' })).toBe(held)
  })
})
