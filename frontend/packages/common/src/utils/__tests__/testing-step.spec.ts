import { describe, expect, it } from 'vitest'
import { parseTestingStep, testingStepAnswer, testingStepText } from '../testing-step'

describe('parseTestingStep', () => {
  it('should read the cases written, the case tried and the case marked', () => {
    const written = parseTestingStep(JSON.stringify({ tool: 'save_test_cases', titles: ['Count shows', ''] }))
    const tried = parseTestingStep(JSON.stringify({ tool: 'use_preview', case_id: 'c-2' }))
    const marked = parseTestingStep(JSON.stringify({ tool: 'mark_test_case', case_id: 'c-1', result: 'failed' }))

    expect(written?.titles).toEqual(['Count shows'])
    expect(tried?.caseId).toBe('c-2')
    expect(tried?.port).toBeNull()
    expect([marked?.caseId, marked?.result]).toEqual(['c-1', 'failed'])
  })

  it('should read nothing from a step that is not testing', () => {
    expect(parseTestingStep(JSON.stringify({ tool: 'read_test_cases' }))).toBeNull()
    expect(parseTestingStep('Read src/app.ts')).toBeNull()
  })
})

describe('testingStepAnswer', () => {
  it('should read where the preview ended, the step that failed and the screenshot', () => {
    const answer = testingStepAnswer(
      JSON.stringify({ ok: true, text: 'At x', address: 'https://x', failed: 'Step 2', shot: 's-1' }),
    )

    expect(answer).toEqual({ ok: true, message: 'At x', address: 'https://x', failed: 'Step 2', shot: 's-1', mark: '' })
  })

  it('should read a refusal', () => {
    expect(testingStepAnswer(JSON.stringify({ ok: false, message: 'No preview yet' }))?.ok).toBe(false)
  })
})

describe('testingStepText', () => {
  it('should say what each call did', () => {
    const marked = parseTestingStep(JSON.stringify({ tool: 'mark_test_case', result: 'failed' }))
    const written = parseTestingStep(JSON.stringify({ tool: 'save_test_cases', titles: ['A', 'B'] }))

    expect([marked && testingStepText(marked), written && testingStepText(written)]).toEqual([
      'Failed a test case',
      'Wrote 2 test cases',
    ])
  })

  it('should say whether the deployed preview or the app in the sandbox was tried', () => {
    const deployed = parseTestingStep(JSON.stringify({ tool: 'use_preview', steps: [] }))
    const sandbox = parseTestingStep(JSON.stringify({ tool: 'use_preview', steps: [], port: 5173 }))

    expect([deployed && testingStepText(deployed), sandbox && testingStepText(sandbox)]).toEqual([
      'Opening the preview',
      'Running the app',
    ])
  })
})
