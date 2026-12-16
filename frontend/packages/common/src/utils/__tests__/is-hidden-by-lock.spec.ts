import { describe, expect, it } from 'vitest'
import { isHiddenByLock } from '../is-hidden-by-lock'

describe('isHiddenByLock', () => {
  it('should hide a locked sprint the road has not reached', () => {
    expect(isHiddenByLock({ is_locked: true, is_preview: false })).toBe(true)
  })

  it('should show the sprint at its kickoff, locked for work but open to read', () => {
    expect(isHiddenByLock({ is_locked: true, is_preview: true })).toBe(false)
  })
})
