import { describe, expect, it } from 'vitest'
import type { QaCase } from '@blacksmith/api'
import { parseTestingStep, type TestingAnswer } from '@blacksmith/common'
import { markEvidence } from '../utils/mark-evidence'
import { testingStepStatus } from '../utils/testing-step-status'

const step = (fields: object) => parseTestingStep(JSON.stringify(fields))!
const answer = (fields: Partial<TestingAnswer>): TestingAnswer => ({
  ok: true,
  message: '',
  address: '',
  failed: '',
  mark: '',
  shot: '',
  ...fields,
})

describe('testingStepStatus', () => {
  it('should show the call working until it answers', () => {
    expect(testingStepStatus(step({ tool: 'use_preview' }), null, true)).toEqual({ label: 'Working', isWorking: true })
  })

  it('should say how the preview went and how the case was marked', () => {
    const preview = step({ tool: 'use_preview' })

    expect(testingStepStatus(preview, answer({ failed: 'Step 2 failed' }), false)?.label).toBe('Step failed')
    expect(testingStepStatus(preview, answer({ ok: false }), false)?.label).toBe("Couldn't open")
    expect(testingStepStatus(step({ tool: 'mark_test_case', result: 'failed' }), answer({}), false)?.intent).toBe(
      'danger',
    )
  })
})

describe('testingStepStatus for a mark answered in words', () => {
  it('should stand as the result it gave', () => {
    const marked = step({ tool: 'mark_test_case', result: 'failed', note: 'No count' })

    expect(testingStepStatus(marked, null, false)).toEqual({ label: 'Failed', intent: 'danger' })
  })
})

describe('markEvidence', () => {
  it("should keep this mark's own screenshots after the case is marked again", () => {
    const shot = (id: string) => ({
      id,
      original_name: '',
      content_type: 'image/png',
      size: 1,
      url: '',
      created_at: '',
    })
    const qaCase = {
      marks: [
        { result: 'passed', note: 'Fixed', evidence: [shot('new')] },
        { result: 'failed', note: 'No count', evidence: [shot('old')] },
      ],
    } as unknown as QaCase

    const evidence = markEvidence(qaCase, step({ tool: 'mark_test_case', result: 'failed', note: 'No count' }), '')

    expect(evidence.map((each) => each.id)).toEqual(['old'])
  })

  it('should find a pass by its result alone, as the checklist keeps no note with one', () => {
    const qaCase = {
      marks: [
        {
          result: 'passed',
          note: '',
          evidence: [{ id: 'shot', original_name: '', content_type: 'image/png', size: 1, url: '', created_at: '' }],
        },
      ],
    } as unknown as QaCase

    const evidence = markEvidence(
      qaCase,
      step({ tool: 'mark_test_case', result: 'passed', note: 'Read 45 AI jobs' }),
      '',
    )

    expect(evidence.map((each) => each.id)).toEqual(['shot'])
  })

  it('should find the mark by the entry it names, after the case passed again', () => {
    const qaCase = {
      marks: [
        { id: 'm2', result: 'passed', note: '', evidence: [] },
        { id: 'm1', result: 'passed', note: '', evidence: [{ id: 'first' }] },
      ],
    } as unknown as QaCase

    const evidence = markEvidence(qaCase, step({ tool: 'mark_test_case', result: 'passed' }), 'm1')

    expect(evidence.map((each) => each.id)).toEqual(['first'])
  })
})
