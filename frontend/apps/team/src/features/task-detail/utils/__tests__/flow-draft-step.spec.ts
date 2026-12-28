import { describe, expect, it } from 'vitest'
import type { FlowDraft } from '@blacksmith/api'
import { flowDraftStep } from '../flow-draft-step'

const spec = (text: string): FlowDraft => ({
  part: 'spec',
  stage: 'specs',
  text,
  approved_at: null,
  approved_by_name: '',
})

describe('flowDraftStep', () => {
  it('should ask for approval once the part is written, to someone who may approve', () => {
    const step = flowDraftStep(spec('Build the form.'), true)

    expect(step.title).toBe('Approve the spec')
    expect(step.action).toBe('approve-draft')
  })

  it('should say the part is being written, with nothing to press, until it is', () => {
    const step = flowDraftStep(spec(''), true)

    expect(step.title).toBe('The spec is being written')
    expect(step.action).toBeNull()
  })

  it('should offer no approval to someone who only reads', () => {
    expect(flowDraftStep(spec('Build the form.'), false).action).toBeNull()
  })
})
