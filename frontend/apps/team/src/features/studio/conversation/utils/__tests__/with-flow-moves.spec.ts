import { describe, expect, it } from 'vitest'
import type { FlowTicketMove } from '@blacksmith/api'
import { withFlowMoves } from '../with-flow-moves'
import { flowMoveByline } from '../flow-move-byline'
import type { TimelineItem } from '../timeline-types'

const message = (id: string, sentAt: string) =>
  ({
    type: 'message',
    id,
    isWaiting: false,
    message: { id, authorId: 1, authorName: 'Tobi', body: 'hi', attachments: [], sentAt, flow: null, runId: null },
  }) as TimelineItem

const move = (id: string, at: string) =>
  ({
    id,
    at,
    task_id: 't',
    task_code: 'T-1',
    stopped: '',
    from_status: 'backlog',
    to_status: 'plan',
    by_name: '',
    runs: [],
  }) as FlowTicketMove

describe('withFlowMoves', () => {
  it('should place each move before the first entry that came after it', () => {
    const items = [message('a', '2026-12-25T10:00:00Z'), message('b', '2026-12-25T10:10:00Z')]

    const placed = withFlowMoves(items, [move('m', '2026-12-25T10:05:00Z'), move('n', '2026-12-25T10:20:00Z')])

    expect(placed.map((item) => item.id)).toEqual(['a', 'flow-move-m', 'b', 'flow-move-n'])
  })

  it('should keep the same entries when there are no moves', () => {
    const items = [message('a', '2026-12-25T10:00:00Z')]

    expect(withFlowMoves(items, [])).toBe(items)
  })
})

describe('flowMoveByline', () => {
  it('should name who moved it, or give only the time when Flow did', () => {
    expect(flowMoveByline('Tobi', '4:43 AM')).toBe('by Tobi · 4:43 AM')
    expect(flowMoveByline('', '4:43 AM')).toBe('4:43 AM')
  })
})
