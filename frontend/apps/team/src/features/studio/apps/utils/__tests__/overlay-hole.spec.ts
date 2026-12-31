import { describe, expect, it } from 'vitest'
import { overlayHole } from '../overlay-hole'

describe('overlayHole', () => {
  it("should cover the window but for the frame's box", () => {
    expect(overlayHole({ top: 40, left: 780, width: 1800, height: 1020 })).toBe(
      'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ' +
        '780px 40px, 2580px 40px, 2580px 1060px, 780px 1060px, 780px 40px)',
    )
  })
})
