import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { isDoneWithUnmergedPr } from '../unmerged-pr'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Add the reviews endpoint',
    code: 'ATL-7',
    status: 'done',
    github_pr_number: 41,
    github_pr_url: 'https://github.com/o/r/pull/41',
    pull_request_status: 'open',
    ...over,
  } as Task
}

describe('isDoneWithUnmergedPr', () => {
  it('should flag a done ticket whose PR is still open', () => {
    expect(isDoneWithUnmergedPr(task())).toBe(true)
  })

  it('should not flag a done ticket whose PR has merged', () => {
    expect(isDoneWithUnmergedPr(task({ pull_request_status: 'merged' }))).toBe(false)
  })

  it('should not flag work that has not reached done yet', () => {
    // In review with an open PR is the ordinary case, not a warning.
    expect(isDoneWithUnmergedPr(task({ status: 'in_review' }))).toBe(false)
  })

  it('should not flag a done ticket that never had a PR', () => {
    // The no-PR completion path closes on a written note instead.
    expect(
      isDoneWithUnmergedPr(
        task({
          github_pr_number: null,
          github_pr_url: '',
          pull_request_status: null,
        }),
      ),
    ).toBe(false)
  })

  it('should treat an unknown PR status as unknown rather than unmerged', () => {
    // No local PullRequest row backs the number — linked by hand, or
    // the webhook never arrived. Warning about it would produce an
    // alert that is wrong and never clears itself.
    expect(isDoneWithUnmergedPr(task({ pull_request_status: null }))).toBe(false)
  })

  it('should flag a done ticket whose PR was closed without merging', () => {
    // Worse than still-open, not better: the change was abandoned and
    // the ticket claims it shipped.
    expect(isDoneWithUnmergedPr(task({ pull_request_status: 'closed' }))).toBe(true)
  })
})
