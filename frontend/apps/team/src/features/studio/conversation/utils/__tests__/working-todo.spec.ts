import { describe, expect, it } from 'vitest'
import { workingTodo } from '../working-todo'
import type { TimelineItem, TurnItem } from '../timeline-types'

const list = {
  type: 'todo',
  id: 'todo-1',
  tasks: [{ id: '1', subject: 'Run the tests', activeForm: 'Running the tests', status: 'in_progress' }],
}

const turn = (extra: Partial<TurnItem> = {}): TimelineItem =>
  ({
    type: 'turn',
    id: 't1',
    sourceId: 'r1',
    at: '2027-01-01T07:15:00Z',
    isLatest: true,
    status: 'replying',
    blocks: [list],
    ...extra,
  }) as unknown as TimelineItem

describe('workingTodo', () => {
  it("should keep the chat's own agent's task list over the composer while it works", () => {
    expect(workingTodo([turn()])).toHaveLength(1)
  })

  it("should leave a stage agent's task list to the stage's box", () => {
    expect(workingTodo([turn({ id: 't0' }), turn({ id: 't2', stagePart: 'tester' })])).toBeNull()
  })
})
