import { describe, expect, it } from 'vitest'
import { needColor } from '../need-color'
import { NEED_LOOK } from '../need-look'

describe('needColor', () => {
  it('should draw a need in the colour of why it waits, as the ticket shows it', () => {
    expect(needColor({ kind: 'attention', tone: 'danger' })).toBe('danger')
  })

  it("should fall back to its kind's colour", () => {
    expect(needColor({ kind: 'review' })).toBe(NEED_LOOK.review.color)
  })
})
