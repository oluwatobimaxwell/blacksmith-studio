import { describe, expect, it } from 'vitest'
import { workingOf } from '../working-of'
import { run } from './flow-map-fixtures'

describe('workingOf', () => {
  it('should hold the tickets, stages and moves with an action queued or running', () => {
    const working = workingOf([
      run(),
      run({ id: 'r2', task_id: 't2', status: 'queued', stage: 'test', from_status: 'build', to_status: 'test' }),
    ])

    expect([...working.tickets]).toEqual(['t1', 't2'])
    expect([...working.stages]).toEqual(['build', 'test'])
    expect([...working.routes]).toEqual(['specs->build', 'build->test'])
  })

  it('should leave out what has finished', () => {
    expect(workingOf([run({ status: 'done' }), run({ id: 'r2', status: 'failed' })]).tickets.size).toBe(0)
  })
})
