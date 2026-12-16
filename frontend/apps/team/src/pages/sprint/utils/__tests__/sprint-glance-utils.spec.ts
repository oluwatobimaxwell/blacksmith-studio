import { describe, expect, it } from 'vitest'
import { burnupToday } from '../burnup-today'

describe('burnupToday', () => {
  it('should read the last day with a reading, against an even pace', () => {
    expect(
      burnupToday({ days: ['Nov 23', 'Nov 24', 'Nov 25'], done: [0, 1, null], ideal: [0, 1.5, 3], scope: 3 }),
    ).toEqual({
      day: 'Nov 24',
      done: 1,
      onPace: 2,
    })
  })

  it('should have nothing to say before the first day', () => {
    expect(burnupToday({ days: ['Nov 23'], done: [null], ideal: [0], scope: 1 })).toBeNull()
  })
})
