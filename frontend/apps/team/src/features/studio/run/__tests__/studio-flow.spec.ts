import { describe, expect, it } from 'vitest'
import type { PrStatus, Task } from '@blacksmith/api'
import { studioFlow, type StudioFlowInput } from '../utils/studio-flow'

const task = (over: Partial<Task> = {}) =>
  ({
    status: 'in_progress',
    github_branch: 'feat/drafts',
    github_branch_url: 'https://github.com/o/r/tree/feat/drafts',
    github_pr_url: 'https://github.com/o/r/pull/41',
    github_pr_number: 41,
    latest_review_result: null,
    pull_request_status: 'open',
    ...over,
  }) as Task
const pr = (over: Partial<PrStatus> = {}) =>
  ({
    pr_number: 41,
    status: 'open',
    mergeable_state: 'clean',
    head_sha: 'c',
    base_ref: 'main',
    checks: [],
    checked_at: null,
    ...over,
  }) as PrStatus

function flow(over: Partial<StudioFlowInput> = {}) {
  const steps = studioFlow({
    task: task(),
    runs: [],
    pr: pr(),
    qa: { gates: true, total: 0, passed: 0, failed: 0 },
    reviewBlockedReason: '',
    ...over,
  })
  return Object.fromEntries(steps.map((step) => [step.key, step]))
}

describe('studioFlow', () => {
  it('should run build, pull request, checks, review, QA, design review and merge in order', () => {
    const keys = studioFlow({
      task: task({ design_review_required: true }),
      runs: [],
      pr: pr({ checks: [{ name: 'lint', result: 'passed', url: '' }] as PrStatus['checks'] }),
      qa: { gates: true, total: 0, passed: 0, failed: 0 },
      reviewBlockedReason: '',
    }).map((step) => step.key)

    expect(keys).toEqual(['build', 'pr', 'checks', 'review', 'qa', 'design', 'merge'])
  })

  it('should stand on the build while the teammate works', () => {
    const steps = flow({ task: task({ github_branch: '', github_pr_url: '' }), runs: [{ state: 'running' }], pr: null })

    expect([steps.build!.state, steps.build!.value]).toEqual(['active', 'Working now'])
    expect(steps.pr!.state).toBe('todo')
  })

  it('should flag checks that did not pass and say what to do', () => {
    const steps = flow({ pr: pr({ checks: [{ name: 'lint', result: 'failed', url: '' }] as PrStatus['checks'] }) })

    expect([steps.checks!.state, steps.checks!.value]).toEqual(['attention', "1 didn't pass"])
    expect(steps.checks!.title).toBe('Fix the failing checks')
  })

  it('should leave out a review the plan does not have', () => {
    const steps = flow({ reviewBlockedReason: 'Your plan has no code review.' })

    expect(steps.review).toBeUndefined()
  })

  it('should stand on QA once the review approved, asking for test cases when there are none', () => {
    const steps = flow({ task: task({ latest_review_result: 'approved' }) })

    expect([steps.review!.state, steps.qa!.state, steps.qa!.value]).toEqual(['done', 'active', 'No test cases yet'])
    expect(steps.qa!.page).toBe('tests')
  })

  it('should leave QA out where the project does not require it, and stand on the merge', () => {
    const steps = flow({
      task: task({ latest_review_result: 'approved' }),
      qa: { gates: false, total: 0, passed: 0, failed: 0 },
    })

    expect([steps.qa, steps.merge!.state]).toEqual([undefined, 'active'])
  })

  it('should end on the merge, which closes the ticket, with no step to accept it first', () => {
    const steps = flow({
      task: task({ latest_review_result: 'approved' }),
      qa: { gates: true, total: 2, passed: 2, failed: 0 },
    })

    expect([steps.qa!.state, steps.accept, steps.merge!.state]).toEqual(['done', undefined, 'active'])
    expect(steps.merge!.hint).toMatch(/closes the ticket/)
  })

  it('should have nothing to merge once a ticket with no pull request is closed', () => {
    const steps = flow({
      task: task({ status: 'done', github_pr_url: '', github_pr_number: null, pull_request_status: null }),
      pr: null,
      qa: { gates: false, total: 0, passed: 0, failed: 0 },
    })

    expect(steps.merge).toBeUndefined()
  })

  it('should leave design review out on a ticket that does not need one', () => {
    const steps = flow({
      task: task({ latest_review_result: 'approved', design_review_required: false }),
      qa: { gates: false, total: 0, passed: 0, failed: 0 },
    })

    expect([steps.design, steps.merge!.state]).toEqual([undefined, 'active'])
  })

  it('should stand on design review once QA has passed, and flag changes asked for', () => {
    const passed = { gates: true, total: 2, passed: 2, failed: 0 }
    const waiting = flow({ task: task({ latest_review_result: 'approved', design_review_required: true }), qa: passed })
    const changes = flow({
      task: task({
        latest_review_result: 'approved',
        design_review_required: true,
        design_review_result: 'changes_requested',
      }),
      qa: passed,
    })

    expect([waiting.design!.state, waiting.design!.title]).toEqual(['active', 'Review the design'])
    expect([changes.design!.state, changes.design!.value]).toEqual(['attention', 'Changes asked for'])
  })

  it('should list only the stages the ticket goes through', () => {
    const keys = studioFlow({
      task: task({ design_review_required: false }),
      runs: [],
      pr: pr(),
      qa: { gates: false, total: 0, passed: 0, failed: 0 },
      reviewBlockedReason: 'Your plan has no code review.',
    }).map((step) => step.key)

    expect(keys).toEqual(['build', 'pr', 'merge'])
  })
})
