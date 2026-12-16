import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { REVIEW_RESULT_META } from '@/shared/utils'
import { derivePipeline, type PipelineStep, type PrState } from '../derive-pipeline'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Add the reviews endpoint',
    code: 'ATL-7',
    status: 'in_progress',
    github_branch: 'feat/reviews',
    github_branch_url: 'https://github.com/o/r/tree/feat/reviews',
    github_pr_url: 'https://github.com/o/r/pull/41',
    github_pr_number: 41,
    latest_review_result: null,
    ...over,
  } as Task
}

function derive(over: Partial<Task> = {}, opts = {}) {
  const steps = derivePipeline({
    task: task(over),
    isUnderReview: false,
    prState: 'open',
    isReadOnly: false,
    ...opts,
  })
  return Object.fromEntries(steps.map((s) => [s.key, s])) as Record<PipelineStep['key'], PipelineStep>
}

describe('derivePipeline', () => {
  it('should stand on the branch step before one is cut', () => {
    const steps = derive({ github_branch: '', github_pr_url: '' })

    expect(steps.branch.state).toBe('active')
    expect(steps.branch.value).toBeNull()
    expect(steps.pr.state).toBe('todo')
  })

  it('should move to the pull request once the branch exists', () => {
    const steps = derive({ github_pr_url: '', github_pr_number: null })

    expect(steps.branch.state).toBe('done')
    expect(steps.branch.value).toBe('feat/reviews')
    expect(steps.pr.state).toBe('active')
  })

  it('should name the pull request with the state GitHub reports', () => {
    expect(derive().pr.value).toBe('#41 · Open')
    expect(derive({}, { prState: 'merged' }).pr.value).toBe('#41 · Merged')
  })

  it('should let a running review beat the stored verdict', () => {
    // The stored result belongs to the previous round and is about to
    // be replaced — reporting it while a pass is running tells the
    // apprentice to fix notes that are already being rewritten.
    const steps = derive({ latest_review_result: 'changes_requested' }, { isUnderReview: true })

    expect(steps.review.value).toBe('Reading it now')
    expect(steps.review.isLive).toBe(true)
  })

  it('should flag a blocking verdict as needing attention', () => {
    const steps = derive({ latest_review_result: 'changes_requested' })

    expect(steps.review.state).toBe('attention')
    expect(steps.review.value).toBe('Changes requested')
  })

  it('should not present an unfinished review as a pass or as in-flight', () => {
    // `incomplete` means the reviewer fell over and nothing was read.
    // It must borrow neither the approval wording nor the waiting one,
    // or the apprentice waits for a verdict that is never coming.
    const steps = derive({ latest_review_result: 'incomplete' })

    expect(steps.review.value).toBe('Not reviewed')
    expect(steps.review.state).toBe('attention')
    expect(steps.done.state).not.toBe('active')
  })

  it('should light up Done once the review has passed', () => {
    const steps = derive({ latest_review_result: 'approved' })

    expect(steps.review.state).toBe('done')
    expect(steps.done.state).toBe('active')
  })

  it('should tone a reached step by the run, and a live one by the verdict', () => {
    // A node already behind them belongs to the pipeline, so a finished
    // run reads as one object rather than four coloured verdicts. Only
    // the node they are standing on borrows the reviewer's tone — which
    // is the one the board card is also showing.
    expect(derive({ latest_review_result: 'approved' }).review.tone).toBe('accent')
    expect(derive({ latest_review_result: 'changes_requested' }).review.tone).toBe(
      REVIEW_RESULT_META.changes_requested.tone,
    )
  })

  it('should leave no step lit on a finished task', () => {
    // Nothing is owed on a closed ticket, and a lit step reads as
    // unfinished business that does not exist.
    const steps = derive({ status: 'done', latest_review_result: 'approved' })

    expect(steps.done.state).toBe('done')
    expect(Object.values(steps).some((s) => s.state === 'active')).toBe(false)
  })

  it('should leave no step lit in an archived sprint', () => {
    // The work is shut to them there, so a lit step is an invitation
    // to an action every control on the page refuses.
    const steps = derive({ github_branch: '', github_pr_url: '' }, { isReadOnly: true })

    expect(Object.values(steps).some((s) => s.state === 'active')).toBe(false)
  })

  it('should mark the steps a cancelled task never reached as skipped', () => {
    const steps = derive({
      status: 'cancelled',
      github_branch: '',
      github_pr_url: '',
    })

    expect(steps.branch.state).toBe('skipped')
    expect(steps.pr.state).toBe('skipped')
    expect(steps.done.value).toBe('Cancelled')
  })

  it('should carry the GitHub links the values point at', () => {
    const steps = derive()

    expect(steps.branch.href).toContain('/tree/feat/reviews')
    expect(steps.pr.href).toContain('/pull/41')
  })
})

describe('the pull request node · work that never landed', () => {
  function prNode(over: Partial<Task> = {}, prState: PrState = 'open') {
    return derivePipeline({
      task: {
        id: 't1',
        code: 'ATL-7',
        status: 'done',
        github_branch: 'feat/reviews',
        github_pr_url: 'https://github.com/o/r/pull/41',
        github_pr_number: 41,
        latest_review_result: 'approved',
        ...over,
      } as Task,
      isUnderReview: false,
      prState,
      isReadOnly: false,
    }).find((s) => s.key === 'pr')
  }

  it('should say a done ticket has not been merged', () => {
    // Blacksmith does not merge on the apprentice's behalf, so "done
    // but still open" is a state the product creates and then has to
    // keep telling the truth about.
    expect(prNode()?.value).toBe('#41 unmerged')
  })

  it('should ask for attention rather than read as complete', () => {
    // A PR exists, so the node is "done" in the shallow sense. It is
    // unfinished in the sense that matters, and beside a Done node
    // that is exactly the contradiction worth showing.
    const node = prNode()

    expect(node?.state).toBe('attention')
    expect(node?.tone).toBe('warning')
  })

  it('should say nothing once it has merged', () => {
    const node = prNode({}, 'merged')

    expect(node?.value).toBe('#41 · Merged')
    expect(node?.state).toBe('done')
  })

  it('should keep its accent tone when there is nothing wrong', () => {
    // `step()` defaults the tone; an override passing `undefined`
    // would win over that default rather than falling back to it.
    expect(prNode({}, 'merged')?.tone).toBe('accent')
  })

  it('should not warn about an open PR on live work', () => {
    // In review with an open PR is the ordinary case.
    const node = prNode({ status: 'in_review' })

    expect(node?.value).toBe('#41 · Open')
    expect(node?.state).toBe('done')
  })

  it('should not guess when GitHub has not been read', () => {
    // Unknown is not unmerged, and a warning that is wrong never
    // clears itself.
    expect(prNode({}, 'unknown')?.state).not.toBe('attention')
  })
})
