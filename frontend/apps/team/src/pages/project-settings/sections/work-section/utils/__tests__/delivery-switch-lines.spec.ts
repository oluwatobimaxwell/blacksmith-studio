import { describe, expect, it } from 'vitest'
import type { SwitchPlan } from '@blacksmith/api'
import { deliverySwitchLines } from '../delivery-switch-lines'

const plan = (fields: Partial<SwitchPlan>): SwitchPlan => ({
  to: 'flow',
  refusal: '',
  revision: 'r1',
  goals: [],
  sprints_completed: [],
  sprints_archived: [],
  sprints_restored: [],
  calls_cancelled: 0,
  tickets: [],
  kept_on_backlog: 0,
  dependencies_dropped: [],
  ...fields,
})

describe('deliverySwitchLines', () => {
  it('should say every change a move to Flow makes', () => {
    expect(
      deliverySwitchLines(
        plan({
          tickets: [
            { status: 'design', count: 2 },
            { status: 'build', count: 1 },
          ],
          goals: ['Payments', 'Refunds'],
          sprints_completed: ['Payments'],
          sprints_archived: ['Refunds'],
          calls_cancelled: 1,
        }),
      ),
    ).toEqual([
      'Onto the board: 2 tickets to Design, 1 ticket to Build.',
      'Become goals: Payments and Refunds.',
      'Completed: Payments.',
      'Archived: Refunds.',
      '1 booked call cancelled.',
    ])
  })

  it('should say where tickets go on the way back to sprints', () => {
    expect(
      deliverySwitchLines(
        plan({
          to: 'sprint',
          tickets: [{ status: 'in_progress', count: 3 }],
          goals: ['Payments'],
          sprints_restored: ['Payments'],
          kept_on_backlog: 2,
          dependencies_dropped: [{ ticket: 'PAY-2', needs: 'PAY-1' }],
        }),
      ),
    ).toEqual([
      'Back to sprints: 3 tickets to In progress.',
      'Goals closed: Payments.',
      'Reopened: Payments.',
      '2 tickets with no sprint to go back to wait on the backlog.',
      'Dependencies removed, their tickets ending on different sprints: PAY-2 needs PAY-1.',
    ])
  })

  it('should say nothing for a project with nothing to move', () => {
    expect(deliverySwitchLines(plan({}))).toEqual([])
  })
})
