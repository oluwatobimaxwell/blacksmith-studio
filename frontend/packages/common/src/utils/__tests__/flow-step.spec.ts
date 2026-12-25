import { describe, expect, it } from 'vitest'
import { flowStepAnswer, parseFlowStep } from '../flow-step'

describe('parseFlowStep', () => {
  it('should read a part written and a ticket moved', () => {
    expect(parseFlowStep('{"tool":"write_ticket_draft","task_id":"t","part":"intent","status":""}')).toEqual({
      tool: 'write_ticket_draft',
      taskId: 't',
      part: 'intent',
      status: '',
    })
    expect(parseFlowStep('{"tool":"set_task_status","task_id":"t","status":"specs"}')?.status).toBe('specs')
  })

  it('should read nothing from another tool or a plain line', () => {
    expect(parseFlowStep('{"tool":"get_task"}')).toBeNull()
    expect(parseFlowStep('Read a file')).toBeNull()
  })
})

describe('flowStepAnswer', () => {
  it('should say whether the call went through and why not', () => {
    expect(flowStepAnswer('{"ok":true,"task":{}}')).toEqual({ ok: true, message: '' })
    expect(flowStepAnswer('{"ok":false,"reason":"x","message":"Approve the intent first."}')).toEqual({
      ok: false,
      message: 'Approve the intent first.',
    })
    expect(flowStepAnswer('')).toBeNull()
  })
})
