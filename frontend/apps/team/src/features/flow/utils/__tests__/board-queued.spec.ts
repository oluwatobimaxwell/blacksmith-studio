import type { FlowBoard } from '@blacksmith/api'
import { describe, expect, it } from 'vitest'

import { boardQueued } from '../board-queued'
import { flowRoom } from '../flow-room'

const entry = { task_id: 't1', stage: 'build', place: 1, blocked: false, asked_by_id: null } as const

describe('boardQueued', () => {
  it('reads the board’s queues', () => {
    expect(boardQueued({ queued: [entry] } as unknown as FlowBoard)).toEqual([entry])
  })

  it('reads none from a server older than the queues, so the board still opens', () => {
    const board = { waiting_for_room: [] } as unknown as FlowBoard
    expect(boardQueued(board)).toEqual([])
    expect(flowRoom(board).queued.size).toBe(0)
  })
})
