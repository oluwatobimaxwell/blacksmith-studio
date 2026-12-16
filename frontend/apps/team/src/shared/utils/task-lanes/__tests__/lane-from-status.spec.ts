import { describe, expect, it } from 'vitest'
import { laneFromStatus } from '../lane-from-status'

describe('laneFromStatus', () => {
  it('should send a walkthrough ticket to the In review lane', () => {
    // It has no column of its own: a state most tickets pass through
    // in minutes does not earn one, and a chip on the card says the
    // same thing for free.
    expect(laneFromStatus('walkthrough')).toBe('in_review')
  })

  it('should never leave a board status without a lane', () => {
    // A status that maps to no column is not hidden, it is lost — the
    // list endpoint returns it, the set-aside drawer does not, and the
    // card ends up on no surface a reader can reach.
    const lanes = ['todo', 'in_progress', 'blocked', 'in_review', 'done']

    for (const status of ['todo', 'in_progress', 'in_review', 'walkthrough', 'blocked', 'done'] as const) {
      expect(lanes).toContain(laneFromStatus(status))
    }
  })

  it('should leave every other status as its own lane', () => {
    expect(laneFromStatus('todo')).toBe('todo')
    expect(laneFromStatus('in_progress')).toBe('in_progress')
    expect(laneFromStatus('blocked')).toBe('blocked')
    expect(laneFromStatus('in_review')).toBe('in_review')
    expect(laneFromStatus('done')).toBe('done')
  })
})
