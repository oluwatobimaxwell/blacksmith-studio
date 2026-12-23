import { describe, expect, it } from 'vitest'
import type { FlowBoard } from '@blacksmith/api'
import { newestBoard } from '../newest-board'

const board = (doneSince: string, limit: number) =>
  ({ done_since: doneSince, board_id: 'b', stages: [{ stage: 'build', limit }] }) as unknown as FlowBoard

describe('newestBoard', () => {
  it('should keep a board fetched after the last one sent live', () => {
    const sent = board('2026-12-16T10:00:00Z', 2)
    const fetched = board('2026-12-16T10:05:00Z', 5)

    expect(newestBoard(fetched, sent)).toBe(fetched)
  })

  it('should take a board sent live after the last fetch', () => {
    const fetched = board('2026-12-16T10:00:00Z', 2)
    const sent = board('2026-12-16T10:05:00Z', 5)

    expect(newestBoard(fetched, sent)).toBe(sent)
  })

  it('should use whichever there is when only one has arrived', () => {
    const only = board('2026-12-16T10:00:00Z', 2)

    expect(newestBoard(only, undefined)).toBe(only)
    expect(newestBoard(undefined, only)).toBe(only)
  })
})
