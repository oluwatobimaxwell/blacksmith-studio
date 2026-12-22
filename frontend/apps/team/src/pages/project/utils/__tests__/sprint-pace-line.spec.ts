import { describe, expect, it } from 'vitest'
import { sprintPaceLine } from '../sprint-pace-line'

const burnup = { days: ['d1', 'd2', 'd3', 'd4'], done: [0, 1, null, null], ideal: [1, 2, 3, 4], scope: 4 }

describe('sprintPaceLine', () => {
  it('should say how much is done against how much of the time has gone', () => {
    expect(sprintPaceLine(burnup, 1, 4)).toBe('1 of 4 done, 50% of the time gone')
  })

  it('should say only what is done when no sprint runs, and that there are no tasks when there are none', () => {
    expect(sprintPaceLine(null, 2, 5)).toBe('2 of 5 done')
    expect(sprintPaceLine(null, 0, 0)).toBe('No tasks yet')
  })
})
