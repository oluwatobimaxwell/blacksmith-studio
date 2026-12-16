import { describe, expect, it } from 'vitest'
import { pullRequestPipeline } from '../pull-request-pipeline'
import { pullRequestSummary } from '../pull-request-summary'
import { pullRequestWait } from '../pull-request-wait'
import type { OpenPullRequest } from '../open-pull-requests'

const NOW = new Date('2026-11-23T12:00:00Z')
const pr = (state: OpenPullRequest['state'], updatedDaysAgo = 0): OpenPullRequest =>
  ({ state, task: { updated_at: new Date(NOW.getTime() - updatedDaysAgo * 86_400_000).toISOString() } }) as never

describe('pullRequestPipeline', () => {
  it('should lay the pull requests along their road, keeping empty steps', () => {
    expect(
      pullRequestPipeline([pr('review'), pr('review'), pr('approved')]).map((step) => [step.label, step.count]),
    ).toEqual([
      ['Drafts', 0],
      ['In review', 2],
      ['Changes requested', 0],
      ['Ready to merge', 1],
    ])
  })
})

describe('pullRequestSummary', () => {
  it('should say how many are open and what waits on whom, starting with a capital', () => {
    expect(pullRequestSummary([pr('review'), pr('changes')])).toEqual({
      title: '2 open pull requests',
      line: 'None ready to merge · 1 waiting for review · 1 sent back for changes',
    })
  })
})

describe('pullRequestWait', () => {
  it('should mark a slow review amber after two days and red after five, and never a draft', () => {
    expect(pullRequestWait(pr('review', 1), NOW).tone).toBeUndefined()
    expect(pullRequestWait(pr('review', 3), NOW).tone).toBe('warning')
    expect(pullRequestWait(pr('changes', 6), NOW).tone).toBe('danger')
    expect(pullRequestWait(pr('draft', 9), NOW).tone).toBeUndefined()
  })
})
