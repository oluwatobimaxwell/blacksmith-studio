import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { flowStageStep } from '../flow-stage-step'

const ticket = (status: Task['status']) => ({ status }) as Task

describe('flowStageStep', () => {
  it('should offer to move a Backlog ticket into Plan', () => {
    const step = flowStageStep(ticket('backlog'), false)

    expect([step?.title, step?.action]).toEqual(['Waiting to be pulled into Plan', 'move-to-plan'])
  })

  it('should send a ticket in Maintain back to Plan', () => {
    expect(flowStageStep(ticket('maintain'), false)?.action).toBe('move-to-plan')
  })

  it('should only say what it waits for to somebody who cannot move it', () => {
    expect(flowStageStep(ticket('backlog'), true)?.action).toBeNull()
  })

  it('should leave Plan and Specs to the part waiting for approval', () => {
    expect(flowStageStep(ticket('plan'), false)).toBeNull()
  })
})
