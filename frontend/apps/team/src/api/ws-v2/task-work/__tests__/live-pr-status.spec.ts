import { describe, expect, it } from 'vitest'
import type { PrStatus } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskLiveEvent } from '../types'
import { livePrStatus } from '../utils/live-pr-status'

const status = (checkedAt: string, mergeable = 'clean'): PrStatus => ({
  pr_number: 1,
  status: 'open',
  mergeable_state: mergeable,
  head_sha: 'a',
  base_ref: 'main',
  checks: [],
  checked_at: checkedAt,
})
const sent = (taskId: string, pullRequest: PrStatus) =>
  ({ data: { action: 'pull_request', task_id: taskId, pull_request: pullRequest } }) as ChannelMessage<TaskLiveEvent>

describe('livePrStatus', () => {
  it('should show what the socket sent last for this ticket', () => {
    const newer = status('2026-09-25T10:05:00Z', 'dirty')

    expect(livePrStatus(status('2026-09-25T10:00:00Z'), [sent('t1', newer)], { task_id: 't1' })).toBe(newer)
  })

  it('should keep the page copy when it is newer', () => {
    const fetched = status('2026-09-25T10:10:00Z')

    expect(livePrStatus(fetched, [sent('t1', status('2026-09-25T10:05:00Z'))], { task_id: 't1' })).toBe(fetched)
  })

  it('should ignore another ticket', () => {
    const fetched = status('2026-09-25T10:00:00Z')

    expect(livePrStatus(fetched, [sent('t2', status('2026-09-25T11:00:00Z'))], { task_id: 't1' })).toBe(fetched)
  })
})

describe('livePrStatus in a chat', () => {
  it('should show what the socket sent last for this chat, not a ticket', () => {
    const newer = status('2026-09-25T10:05:00Z', 'dirty')
    const forChat = {
      data: { action: 'pull_request', session_id: 's1', pull_request: newer },
    } as ChannelMessage<TaskLiveEvent>

    expect(livePrStatus(null, [sent('s1', status('2026-09-25T11:00:00Z')), forChat], { session_id: 's1' })).toBe(newer)
  })
})
