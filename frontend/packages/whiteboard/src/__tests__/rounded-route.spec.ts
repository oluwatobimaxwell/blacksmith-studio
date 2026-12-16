import { describe, expect, it } from 'vitest'
import { roundedRoute } from '../elements/arrow/rounded-route'

describe('roundedRoute', () => {
  it('should draw a straight route as one line', () => {
    expect(
      roundedRoute(
        [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
        8,
      ),
    ).toBe('M0,0 L100,0')
  })

  it('should round a bend, less where the pieces are short', () => {
    expect(
      roundedRoute(
        [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
          { x: 100, y: 100 },
        ],
        8,
      ),
    ).toBe('M0,0 L92,0 Q100,0 100,8 L100,100')
    expect(
      roundedRoute(
        [
          { x: 0, y: 0 },
          { x: 6, y: 0 },
          { x: 6, y: 100 },
        ],
        8,
      ),
    ).toContain('L3,0 Q6,0 6,3')
  })
})
