import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { derivePipeline, type PipelineStep, type QaProgress } from '../derive-pipeline'

function steps(over: Partial<Task>, qa: QaProgress | null) {
  return derivePipeline({
    task: {
      id: 't1',
      title: 'Add the reviews endpoint',
      status: 'in_review',
      github_branch: 'feat/reviews',
      github_pr_url: 'https://github.com/o/r/pull/41',
      github_pr_number: 41,
      latest_review_result: 'approved',
      ...over,
    } as Task,
    isUnderReview: false,
    prState: 'open',
    isReadOnly: false,
    qa,
  })
}

const byKey = (list: ReturnType<typeof steps>) =>
  Object.fromEntries(list.map((step) => [step.key, step])) as Record<PipelineStep['key'], PipelineStep>

describe('derivePipeline: QA', () => {
  it('should put QA after review and before done', () => {
    const keys = steps({}, { total: 3, passed: 1, failed: 0, left: 2 }).map((step) => step.key)

    expect(keys).toEqual(['branch', 'pr', 'review', 'qa', 'done'])
  })

  it('should have no QA step where QA does not apply', () => {
    expect(steps({}, null).map((step) => step.key)).not.toContain('qa')
  })

  it('should be the step to work on once the review passed, and hold done', () => {
    const { qa, done } = byKey(steps({}, { total: 3, passed: 1, failed: 0, left: 2 }))

    expect([qa.state, qa.value]).toEqual(['active', '1 of 3 passed'])
    expect(done.state).toBe('todo')
  })

  it('should ask for test cases when none were written', () => {
    const { qa, done } = byKey(steps({}, { total: 0, passed: 0, failed: 0, left: 0 }))

    expect([qa.state, qa.value]).toEqual(['active', 'No test cases yet'])
    expect(done.state).toBe('todo')
  })

  it('should flag a failed case', () => {
    const { qa } = byKey(steps({}, { total: 3, passed: 1, failed: 1, left: 2 }))

    expect([qa.state, qa.value]).toEqual(['attention', '1 failed'])
  })

  it('should wait for the review before asking anyone to test', () => {
    const { qa } = byKey(steps({ latest_review_result: null }, { total: 3, passed: 0, failed: 0, left: 3 }))

    expect(qa.state).toBe('todo')
  })

  it('should let done go ahead once every case passed', () => {
    const { qa, done } = byKey(steps({}, { total: 3, passed: 3, failed: 0, left: 0 }))

    expect([qa.state, qa.value]).toEqual(['done', 'All 3 passed'])
    expect(done.state).toBe('active')
  })
})

describe('derivePipeline: design review', () => {
  const passed: QaProgress = { total: 2, passed: 2, failed: 0, left: 0 }

  it('should put design review after QA on a ticket that needs one', () => {
    const keys = steps({ design_review_required: true }, passed).map((step) => step.key)

    expect(keys).toEqual(['branch', 'pr', 'review', 'qa', 'design', 'done'])
  })

  it('should leave it out on a ticket that does not need one', () => {
    expect(steps({ design_review_required: false }, passed).map((step) => step.key)).not.toContain('design')
  })

  it('should wait on it once QA has passed, holding done until it is approved', () => {
    const waiting = byKey(steps({ design_review_required: true, design_review_result: '' }, passed))
    const approved = byKey(steps({ design_review_required: true, design_review_result: 'approved' }, passed))

    expect([waiting.design.state, waiting.done.state]).toEqual(['active', 'todo'])
    expect([approved.design.state, approved.done.state]).toEqual(['done', 'active'])
  })
})
