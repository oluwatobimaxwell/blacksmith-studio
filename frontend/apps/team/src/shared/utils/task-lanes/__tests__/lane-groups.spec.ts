import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { laneGroups } from '../lane-groups'

const task = (id: string, status: string) => ({ id, status }) as unknown as Task

describe('laneGroups', () => {
  it('should group tasks under the board lanes in the order work moves, leaving empty lanes out', () => {
    const groups = laneGroups([task('a', 'done'), task('b', 'todo'), task('c', 'blocked'), task('d', 'walkthrough')])

    expect(groups.map((group) => [group.lane.id, group.tasks.map((each) => each.id)])).toEqual([
      ['todo', ['b']],
      ['in_review', ['d']],
      ['blocked', ['c']],
      ['done', ['a']],
    ])
  })
})
