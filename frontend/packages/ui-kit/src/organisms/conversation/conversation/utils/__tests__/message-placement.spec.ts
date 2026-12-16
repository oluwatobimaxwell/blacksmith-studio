import { describe, expect, it } from 'vitest'
import { messagePlacements } from '../message-placement'

const msg = (id: string, senderId: string, createdAt: string) => ({ id, senderId, createdAt, contentBlocks: [] })

describe('messagePlacements', () => {
  it('should stack one sender’s messages sent close together into a run', () => {
    const placements = messagePlacements([
      msg('1', 'a', '2026-10-17T10:00:00'),
      msg('2', 'a', '2026-10-17T10:02:00'),
      msg('3', 'b', '2026-10-17T10:03:00'),
    ])

    expect(placements.map((p) => [p.continues, p.continued])).toEqual([
      [false, true],
      [true, false],
      [false, false],
    ])
  })

  it('should start a new run after a long pause, so the time shows again', () => {
    const [, second] = messagePlacements([msg('1', 'a', '2026-10-17T10:00:00'), msg('2', 'a', '2026-10-17T10:30:00')])

    expect(second?.continues).toBe(false)
  })

  it('should mark the first message of each day', () => {
    const placements = messagePlacements([msg('1', 'a', '2026-10-16T23:58:00'), msg('2', 'a', '2026-10-17T00:01:00')])

    expect(placements.map((p) => [p.startsDay, p.continues])).toEqual([
      [true, false],
      [true, false],
    ])
  })
})
