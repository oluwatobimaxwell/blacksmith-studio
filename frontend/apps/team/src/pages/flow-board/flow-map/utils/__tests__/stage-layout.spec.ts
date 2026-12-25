import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { shownTickets } from '../shown-tickets'
import { stagePosition } from '../stage-position'

describe('stagePosition', () => {
  it('should snake the path down its rows: Specs at the end of the top row, Build under Plan, Test starting the bottom', () => {
    const [plan, specs, build, test, maintain] = (['plan', 'specs', 'build', 'test', 'maintain'] as const).map(
      stagePosition,
    )

    expect(specs!.x).toBeGreaterThan(plan!.x)
    expect([build?.x, build!.y > plan!.y]).toEqual([plan?.x, true])
    expect([test?.x, test!.y > build!.y]).toEqual([0, true])
    expect([maintain?.x, maintain?.y]).toEqual([specs?.x, build?.y])
  })
})

describe('shownTickets', () => {
  it('should list the first four and count the rest', () => {
    const tasks = Array.from({ length: 6 }, (_, index) => ({ id: `t${index}` }) as Task)

    expect([shownTickets(tasks).shown.length, shownTickets(tasks).more]).toEqual([4, 2])
  })
})
