import type { Task, TaskStatusEnum } from '@blacksmith/api'
import type { NextStep } from './derive-next-step'

/** The Flow stages before any code is written: no branch, pull request or teammate is asked of them. */
export const FLOW_BEFORE_CODE: readonly TaskStatusEnum[] = ['backlog', 'plan', 'specs', 'maintain']

const step = (over: Pick<NextStep, 'title' | 'body'> & Partial<NextStep>): NextStep => ({
  action: null,
  actionLabel: '',
  secondaryAction: null,
  secondaryLabel: '',
  isOurFault: false,
  ...over,
})

/** A Flow ticket before Build, with no part waiting for approval: what it waits for, and the move a person can make.
 *  None in Plan or Specs, where the part to approve is the step. */
export function flowStageStep(task: Task, isReadOnly: boolean): NextStep | null {
  const move = isReadOnly ? {} : { action: 'move-to-plan' as const, actionLabel: 'Move to Plan' }
  switch (task.status) {
    case 'backlog':
      return step({
        title: 'Waiting to be pulled into Plan',
        body: 'Flow pulls it in when Plan has room. Move it now to start on it first.',
        ...move,
      })
    case 'maintain':
      return step({
        title: 'Take it back to Plan',
        body: 'It was raised after it shipped. Planning it again says what the fix is for.',
        ...move,
      })
    default:
      return null
  }
}
