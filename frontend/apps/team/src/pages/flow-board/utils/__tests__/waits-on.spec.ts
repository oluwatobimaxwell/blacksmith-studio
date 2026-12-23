import { describe, expect, it } from 'vitest'
import { waitsOn } from '../waits-on'
import { board, task } from './flow-board-fixtures'

const waits = board({
  waiting_on: [
    { task_id: 'a', user_id: 7, reason: 'accept', since: '2026-12-20T00:00:00Z' },
    { task_id: 'b', user_id: 8, reason: 'qa', since: '2026-12-21T00:00:00Z' },
  ],
})

describe('waitsOn', () => {
  it('should keep only the tickets waiting on this person', () => {
    const mine = waitsOn(waits, [task('a', 'deploy'), task('b', 'test')], 7)
    expect(mine.map((wait) => [wait.task.id, wait.reason])).toEqual([['a', 'accept']])
  })

  it('should give nothing before the person is known', () => {
    expect(waitsOn(waits, [task('a', 'deploy')], null)).toEqual([])
  })

  it('should leave out a wait whose ticket is not on the board yet', () => {
    expect(waitsOn(waits, [], 7)).toEqual([])
  })
})
