import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { shownTickets } from '../shown-tickets'
import { stagePosition } from '../stage-position'

describe('stagePosition', () => {
  it('should lay the path out in one row, left to right, with Maintain under Test', () => {
    const [plan, specs, build, test, maintain] = (['plan', 'specs', 'build', 'test', 'maintain'] as const).map(
      stagePosition,
    )

    expect([plan!.y, specs!.y, build!.y, test!.y]).toEqual([0, 0, 0, 0])
    expect(plan!.x < specs!.x && specs!.x < build!.x && build!.x < test!.x).toBe(true)
    expect([maintain?.x, maintain!.y > 0]).toEqual([test?.x, true])
  })
})

describe('shownTickets', () => {
  it('should list the first four and count the rest', () => {
    const tasks = Array.from({ length: 6 }, (_, index) => ({ id: `t${index}` }) as Task)

    expect([shownTickets(tasks).shown.length, shownTickets(tasks).more]).toEqual([4, 2])
  })
})
