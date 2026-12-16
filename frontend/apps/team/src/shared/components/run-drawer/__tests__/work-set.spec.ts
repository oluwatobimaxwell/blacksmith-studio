import { describe, expect, it } from 'vitest'
import type { ActiveReview } from '@blacksmith/common/github'
import { ReviewSet } from '@blacksmith/common/review-drawer'
import type { ActiveRun } from '@/api/hooks/tasks'
import { RunSet } from '../run-set'
import { WorkSet } from '../work-set'

function run(over: Partial<ActiveRun> = {}): ActiveRun {
  return {
    runId: 'r1',
    taskId: 't1',
    sprintId: 's1',
    taskCode: 'TXN-001',
    taskTitle: 'A ticket',
    agentSlug: 'tunde',
    kind: 'implement',
    state: 'running',
    ownerId: null,
    ownerName: '',
    sandboxState: 'ready',
    conversationId: null,
    since: 1_700_000_000,
    ...over,
  }
}

function review(over: Partial<ActiveReview> = {}): ActiveReview {
  return {
    prNumber: 19,
    taskId: 't9',
    sprintId: 's1',
    taskCode: 'TXN-009',
    state: 'reviewing',
    since: null,
    steps: [],
    ...over,
  }
}

function work(runs: ActiveRun[], reviews: ActiveReview[] = []) {
  return new WorkSet(new RunSet(runs), new ReviewSet(reviews))
}

describe('WorkSet', () => {
  it("should count a review among the one agent's work", () => {
    const set = work(
      [
        run(),
        run({ runId: 'r2', taskId: 't2', agentSlug: 'ada' }),
        run({ runId: 'r3', taskId: 't3', agentSlug: 'ada' }),
      ],
      [review()],
    )

    expect(set.workingLine('Tunde')).toBe('Tunde is working on 4 things')
  })

  it('should count a review beside a ticket as two things', () => {
    const set = work([run({ agentSlug: 'lars' })], [review()])

    expect(set.workingLine('Lars')).toBe('Lars is working on 2 things')
  })

  it('should name the pull request when no ticket owns it', () => {
    const set = work([], [review({ taskId: null, sprintId: null, taskCode: '' })])

    expect(set.workingLine('Lars')).toBe('Lars is reviewing PR #19')
  })

  it('should say the ticket a review belongs to', () => {
    expect(work([], [review()]).workingLine('Lars')).toBe('Lars is reviewing TXN-009 (PR #19)')
  })

  it('should leave the ticket sentence alone when nobody is reviewing', () => {
    const set = work([run()])

    expect(set.workingLine('Tunde')).toBe('Tunde is working on TXN-001')
  })

  it('should not call a stopped review work', () => {
    const set = work([], [review({ state: 'cancelled' })])

    expect(set.isWorking).toBe(false)
    expect(set.stoppingLine).toBe('Stopping the review on TXN-009 (PR #19)')
  })

  it('should call a queued review work, since it is accepted', () => {
    expect(work([], [review({ state: 'queued' })]).isWorking).toBe(true)
  })

  it('should say nobody is working when there is nothing at all', () => {
    const set = work([])

    expect(set.isEmpty).toBe(true)
    expect(set.title).toBe('Nobody is working right now')
  })

  it('should draw the review of a teammate ticket as that ticket, and not stream it', () => {
    const set = work(
      [run({ runId: 'rv', taskId: 't9', agentSlug: 'lars', kind: 'review' })],
      [review({ taskId: 't9' })],
    )

    expect(set.reviews.rows).toEqual([])
    expect(set.runs.running.map((each) => each.agentSlug)).toEqual(['lars'])
    expect(set.count).toBe(1)
  })

  it('should stream the review of a ticket a person works, with no ticket row for it', () => {
    const set = work([run()], [review({ taskId: 't9' })])

    expect(set.reviews.rows.map((each) => each.taskId)).toEqual(['t9'])
    expect(set.runs.running.map((each) => each.taskId)).toEqual(['t1'])
    expect(set.count).toBe(2)
  })
})
