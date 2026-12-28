import { describe, expect, it } from 'vitest'
import type { FlowDraft } from '@blacksmith/api'
import { draftOfStage } from '../draft-awaited'

const draft = (part: FlowDraft['part'], stage: FlowDraft['stage']): FlowDraft => ({
  part,
  stage,
  text: '',
  approved_at: null,
  approved_by_name: '',
})

describe('draftOfStage', () => {
  it('should give the part the ticket’s stage drafts, and nothing outside Plan and Specs', () => {
    const drafts = [draft('intent', 'plan'), draft('spec', 'specs')]

    expect(draftOfStage(drafts, 'specs')?.part).toBe('spec')
    expect(draftOfStage(drafts, 'build')).toBeUndefined()
  })
})
