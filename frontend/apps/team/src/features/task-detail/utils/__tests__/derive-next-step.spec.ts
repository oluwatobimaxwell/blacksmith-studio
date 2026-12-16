import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { deriveNextStep } from '../derive-next-step'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Add the reviews endpoint',
    code: 'ATL-7',
    status: 'in_progress',
    github_branch: 'feat/reviews',
    github_pr_url: 'https://github.com/o/r/pull/41',
    github_pr_number: 41,
    latest_review_result: null,
    ...over,
  } as Task
}

function derive(over: Partial<Task> = {}, opts = {}) {
  return deriveNextStep({
    task: task(over),
    isGithubConnected: true,
    isUnderReview: false,
    isReadOnly: false,
    ...opts,
  })
}

describe('deriveNextStep', () => {
  it('should say nothing on a closed task', () => {
    // Done and cancelled have no next step; a panel insisting
    // otherwise would be noise on every finished ticket.
    expect(derive({ status: 'done' })).toBeNull()
    expect(derive({ status: 'cancelled' })).toBeNull()
  })

  it('should say nothing in an archived sprint', () => {
    expect(derive({}, { isReadOnly: true })).toBeNull()
  })

  it('should ask for a branch before anything else', () => {
    const next = derive({ github_branch: '', github_pr_url: '' })

    expect(next?.title).toBe('Start by cutting a branch')
    expect(next?.action).toBe('create-branch')
  })

  it('should ask for a PR once a branch exists', () => {
    const next = derive({ github_pr_url: '' })

    expect(next?.title).toMatch(/open a pull request/i)
    expect(next?.action).toBe('open-pr')
  })

  it('should not skip ahead to a verdict from a previous PR', () => {
    // The first unmet precondition wins. A stored verdict is only
    // meaningful once there is a PR for it to be about — otherwise a
    // task whose PR was unlinked would tell them to move to Done.
    const next = derive({
      github_pr_url: '',
      latest_review_result: 'approved',
    })

    expect(next?.action).toBe('open-pr')
  })

  it('should ask for a review when none has been asked for', () => {
    const next = derive({ status: 'in_progress' })

    expect(next).toMatchObject({ action: 'request-review', actionLabel: 'Request a review' })
  })

  it('should still ask for a review once moved to In review, since the move starts none', () => {
    const next = derive({ status: 'in_review' })

    expect(next?.action).toBe('request-review')
  })

  it('should let a running review beat the stored verdict', () => {
    // The stored result belongs to the previous round and is about to
    // be replaced. Telling them to act on it mid-run sends them to
    // fix notes that are already being rewritten.
    const next = derive({ latest_review_result: 'changes_requested' }, { isUnderReview: true })

    expect(next?.title).toMatch(/reading it now/i)
    expect(next?.action).toBeNull()
  })

  it('should not restate the verdict the header chip already shows', () => {
    // The chip beside the title says "Changes requested". A panel
    // titled "Next step" that says the same thing back is furniture.
    const next = derive({ latest_review_result: 'changes_requested' })

    expect(next?.title).not.toMatch(/changes requested/i)
  })

  it('should route changes requested to a re-review', () => {
    const next = derive({ latest_review_result: 'changes_requested' })

    expect(next?.title).toBe("Work through the reviewer's notes")
    expect(next?.action).toBe('request-review')
    expect(next?.isOurFault).toBe(false)
  })

  it('should own an unfinished review as our failure', () => {
    // The apprentice did nothing wrong and there is nothing in their
    // code to fix. Saying so is the difference between a bug report
    // and an accusation.
    const next = derive({ latest_review_result: 'incomplete' })

    expect(next?.isOurFault).toBe(true)
    expect(next?.action).toBe('request-review')
    expect(next?.body).toMatch(/our end/i)
  })

  it('should send an approved task to Done', () => {
    const next = derive({ latest_review_result: 'approved' })

    expect(next?.action).toBe('move-to-done')
  })

  it('should explain a disconnected project without blaming them', () => {
    const next = derive({}, { isGithubConnected: false })

    expect(next?.isOurFault).toBe(true)
    expect(next?.action).toBeNull()
  })

  it('should speak as the agent rather than as a system', () => {
    // The panel carries the agent's mark. Copy written about the
    // owner in the third person, or as a form instruction, breaks
    // that the moment it is read.
    const branch = derive({ github_branch: '', github_pr_url: '' })
    const blocked = derive({}, { isGithubConnected: false })

    // First person where it is the one acting on it.
    expect(blocked?.body).toMatch(/I'm on it/i)
    // Second person to the owner, never "the user".
    expect(branch?.body).toMatch(/\byou\b/i)
    // Contractions: it speaks, it does not file a notice.
    expect(branch?.body).toMatch(/it's|you'll/)
    expect(blocked?.body).not.toMatch(/\byour EM\b/i)
  })

  it('should always give an actionable step something to press', () => {
    // Guards the shape rather than any one branch: a step that asks
    // for an action must carry a label for its button.
    const cases: Partial<Task>[] = [
      { github_branch: '', github_pr_url: '' },
      { github_pr_url: '' },
      { status: 'in_progress' },
      { latest_review_result: 'changes_requested' },
      { latest_review_result: 'incomplete' },
      { latest_review_result: 'approved' },
    ]

    for (const over of cases) {
      const next = derive(over)
      expect(next).not.toBeNull()
      if (next?.action) expect(next.actionLabel).not.toBe('')
    }
  })
})
