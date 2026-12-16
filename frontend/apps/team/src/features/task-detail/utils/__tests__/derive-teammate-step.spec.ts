import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { deriveTeammateStep } from '../derive-teammate-step'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Add the reviews endpoint',
    code: 'ATL-7',
    status: 'in_progress',
    assignee_agent_slug: 'tunde',
    github_branch: 'feat/reviews',
    github_pr_url: 'https://github.com/o/r/pull/41',
    github_pr_number: 41,
    latest_review_result: null,
    ...over,
  } as Task
}

const opensWorkArea = (next: ReturnType<typeof derive>) =>
  next?.action === 'open-run-studio' || next?.secondaryAction === 'open-run-studio'

function derive(over: Partial<Task> = {}, opts = {}) {
  return deriveTeammateStep({
    task: task(over),
    isGithubConnected: true,
    isUnderReview: false,
    isReadOnly: false,
    ...opts,
  })
}

describe('deriveTeammateStep', () => {
  it('should only open its studio on a closed task', () => {
    for (const status of ['done', 'cancelled'] as const) {
      const next = derive({ status })

      expect(next?.action, status).toBe('open-run-studio')
      expect(next?.secondaryAction, status).toBeNull()
    }
  })

  it('should open its studio on a closed task nobody may change any more', () => {
    expect(derive({ status: 'done' }, { isReadOnly: true })?.action).toBe('open-run-studio')
  })

  it('should say nothing in an archived sprint', () => {
    expect(derive({}, { isReadOnly: true })).toBeNull()
  })

  it('should never tell the owner to cut the branch themselves', () => {
    // The whole reason this derivation exists: the other one hands
    // the reader an instruction for work they are not doing.
    const next = derive({ github_branch: '', github_pr_url: '' })

    expect(next?.action).not.toBe('create-branch')
    expect(next?.speaker).toBe('agent')
  })

  it('should send the owner to the studio to start before anything exists', () => {
    const next = derive({ github_branch: '', github_pr_url: '' })

    expect(next?.action).toBe('open-run-studio')
    expect(next?.actionLabel).toBe('Open chat')
    expect(next?.secondaryAction).toBeNull()
  })

  it('should keep the studio reachable whatever the step says', () => {
    expect(opensWorkArea(derive({ github_pr_url: '' }))).toBe(true)
    expect(opensWorkArea(derive({}, { isUnderReview: true }))).toBe(true)
    expect(opensWorkArea(derive({ latest_review_result: 'approved' }))).toBe(true)
    expect(opensWorkArea(derive({ status: 'in_progress' }))).toBe(true)
  })

  it('should keep the chat the main way forward, with what the step asks of the owner beside it', () => {
    const next = derive({ status: 'in_progress' })

    expect(next).toMatchObject({
      speaker: 'agent',
      action: 'open-run-studio',
      actionLabel: 'Open chat',
      secondaryAction: 'request-review',
      secondaryLabel: 'Request a review',
    })
  })

  it('should offer no studio when there is no repository to run in', () => {
    // Without GitHub there is no run to start, so the door would open
    // on an empty room.
    const next = derive({}, { isGithubConnected: false })

    expect(opensWorkArea(next)).toBe(false)
  })

  it('should speak as the reviewer while a review is running', () => {
    const next = derive({}, { isUnderReview: true })

    expect(next?.speaker).toBe('reviewer')
  })

  it('should not read last round’s verdict while one is running', () => {
    // The stored result belongs to the previous round and is about to
    // be replaced.
    const next = derive({ latest_review_result: 'approved' }, { isUnderReview: true })

    expect([next?.action, next?.secondaryAction]).not.toContain('move-to-done')
  })

  it('should point at the notes when the reviewer asked for changes', () => {
    const next = derive({ latest_review_result: 'changes_requested' })

    expect(next?.speaker).toBe('reviewer')
    expect(next?.secondaryAction).toBe('request-review')
  })

  it('should ask the owner to read it before closing an approval', () => {
    // A passed review is the reviewer's opinion, not the owner's
    // sign-off, and the owner is the one accountable for the ticket.
    const next = derive({ latest_review_result: 'approved' })

    expect(next?.secondaryAction).toBe('move-to-done')
    expect(next?.secondaryLabel).toBe('Close it out')
    expect(next?.body).toMatch(/read the change yourself/i)
  })

  it('should blame us rather than the teammate for an unfinished pass', () => {
    const next = derive({ latest_review_result: 'incomplete' })

    expect(next?.isOurFault).toBe(true)
    expect(next?.secondaryAction).toBe('request-review')
  })

  it('should own a missing GitHub connection', () => {
    const next = derive({}, { isGithubConnected: false })

    expect(next?.isOurFault).toBe(true)
    expect(next?.speaker).toBe('agent')
    expect(next?.action).toBeNull()
  })

  describe('with a run on the ticket', () => {
    const live = (state: 'running' | 'queued') => ({
      runId: 'r1',
      taskId: 't1',
      sprintId: 's1',
      taskCode: 'ATL-7',
      taskTitle: 'Add the reviews endpoint',
      agentSlug: 'tunde',
      state,
      sandboxState: 'ready',
      conversationId: null,
      since: 1_700_000_000,
    })

    it('should say the teammate is on it rather than ask to start them', () => {
      const next = derive({ github_branch: '', github_pr_url: '' }, { liveRun: live('running') })

      expect(next?.title).toBe("I'm on it now")
      expect(next?.liveRun?.state).toBe('running')
      expect(next?.action).toBe('open-run-studio')
    })

    it('should say the teammate is waiting their turn when queued', () => {
      const next = derive({ github_branch: '', github_pr_url: '' }, { liveRun: live('queued') })

      expect(next?.title).toBe('Waiting for my turn')
    })

    it('should report the work in flight over what was last pushed', () => {
      expect(derive({}, { liveRun: live('running') })?.title).toBe("I'm on it now")
    })

    it('should leave the review to the reviewer', () => {
      expect(derive({}, { isUnderReview: true, liveRun: live('running') })?.speaker).toBe('reviewer')
    })
  })

  describe('with QA on', () => {
    const approved = { latest_review_result: 'approved' as const }

    it('should send the owner to run the cases while any are left', () => {
      const next = derive(approved, { qa: { total: 9, left: 3 } })

      expect(next?.title).toBe('Run the test cases, then close it out')
      expect(next?.body).toContain('3 of 9')
      expect(next?.action).toBe('open-run-studio')
    })

    it('should offer to close once every case has passed', () => {
      const next = derive(approved, { qa: { total: 9, left: 0 } })

      expect(next?.secondaryAction).toBe('move-to-done')
    })
  })
})
