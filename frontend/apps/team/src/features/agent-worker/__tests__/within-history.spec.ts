import { describe, expect, it } from 'vitest'
import { withinHistory } from '../utils/within-history'

const row = (id: string, at: string) => ({ id, created_at: `2026-09-24T${at}:00.000000Z` })
const START = '2026-09-24T10:05:00.000000Z'

describe('withinHistory', () => {
  it('should leave every row while the history reaches the chat start', () => {
    const rows = [row('old', '09:00'), row('r1', '10:06')]

    expect(withinHistory(rows, [row('r1', '10:06')], null)).toBe(rows)
  })

  it('should drop a row the socket added from before the loaded history starts', () => {
    const loaded = [row('r1', '10:06')]

    const kept = withinHistory([row('old', '09:00'), ...loaded, row('new', '10:30')], loaded, START)

    expect(kept.map((each) => each.id)).toEqual(['r1', 'new'])
  })

  it('should keep every loaded row, even one made at the moment the history starts', () => {
    const loaded = [row('edge', '10:05'), row('r1', '10:06')]

    expect(withinHistory(loaded, loaded, START)).toBe(loaded)
  })
})
