import { describe, expect, it } from 'vitest'
import { cardPlace } from '../utils/card-place'

describe('cardPlace', () => {
  it('should open a card on the left of a point near the right edge', () => {
    expect(cardPlace({ left: 100, top: 200 }, 1000).left).toBe(114)
    expect(cardPlace({ left: 900, top: 2 }, 1000)).toEqual({ left: 586, top: 14 })
  })
})
