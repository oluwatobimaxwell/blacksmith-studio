import { useMemo } from 'react'
import type { Sprint, Task } from '@blacksmith/api'
import { useUnmergedWork } from './use-unmerged-work'
import { canCompleteSprint } from '../utils'
import { sprintProgress } from '@/shared/utils'

/** What the user should be nudged to do right now on this sprint.
 *
 * The sprint page renders ONE banner from this — the priority ladder
 * here is the only place that decides which call-to-action wins, so
 * the page doesn't end up stacking three half-relevant prompts at
 * once. */
export type SprintNextAction = StartSprintAction | UnmergedWorkAction | CompleteSprintAction | NoneAction

export interface StartSprintAction {
  kind: 'start-sprint'
  title: string
  description: string
}

export interface CompleteSprintAction {
  kind: 'complete-sprint'
  title: string
  description: string
}

export interface UnmergedWorkAction {
  kind: 'unmerged-work'
  title: string
  description: string
  /** The done tickets whose pull requests are still open. The banner
   *  offers a direct link when there is exactly one; beyond that the
   *  description names them and the board carries the rest. */
  tasks: Task[]
}

export interface NoneAction {
  kind: 'none'
}

/**
 * Picks the single most relevant next-action banner for a sprint.
 *
 * Priority ladder:
 *
 *   0. **None** — the sprint is a planner proposal still waiting for
 *      acceptance, which the team app does not decide: nothing to start.
 *   1. **Start sprint** — `planned`. Apprentice-driven flip to
 *      `active`.
 *   2. **Unmerged work** — done tickets whose pull requests never
 *      merged. Above `complete-sprint` on purpose: that banner says
 *      "every task on this sprint is done", which is not true of work
 *      that is not in the repo, and wrapping up on top of it is the
 *      mistake worth interrupting. Carries the `Complete sprint`
 *      button when the transition is available, so warning about it
 *      never strands it.
 *   3. **Complete sprint** — `active` with every task closed.
 *   4. **None** — `active` with work still open (board takes focus),
 *      or `archived`.
 *
 * Unmerged work is the one rung that also fires on a `completed`
 * sprint. Going quiet the moment the sprint wraps would repeat the
 * bug this exists to fix, one level up: the warning would stop
 * exactly when the record starts claiming the work shipped.
 */
export function useSprintNextAction(sprint: Sprint | undefined): SprintNextAction {
  const unmerged = useUnmergedWork({ sprintId: sprint?.id })

  return useMemo(() => {
    if (!sprint) return { kind: 'none' }

    // A planner proposal nobody accepted cannot start, and the team app
    // has no acceptance: say nothing rather than offer a refused start.
    if (sprint.awaiting_acceptance) return { kind: 'none' }

    if (sprint.status === 'planned') return _startSprint(sprint)

    if (sprint.status === 'active') {
      if (unmerged.length > 0) return _unmergedWork(unmerged)
      if (canCompleteSprint(sprint)) return _completeSprint(sprint)
      // Active sprint with work still open: render nothing. The board
      // is the focus.
      return { kind: 'none' }
    }

    if (sprint.status === 'completed' && unmerged.length > 0) {
      return _unmergedWork(unmerged)
    }

    return { kind: 'none' }
  }, [sprint, unmerged])
}

function _startSprint(sprint: Sprint): StartSprintAction {
  const total = sprint.task_counts ? sprintProgress(sprint.task_counts).inScope : 0
  const noun = total === 1 ? 'task' : 'tasks'
  return {
    kind: 'start-sprint',
    title: `Ready to start ${sprint.name}?`,
    description:
      total > 0
        ? `${total} ${noun} are queued up. Starting locks the plan in ` + 'and gets the work moving.'
        : 'Starting locks the plan in and gets the work moving.',
  }
}

function _completeSprint(sprint: Sprint): CompleteSprintAction {
  return {
    kind: 'complete-sprint',
    title: `Complete ${sprint.name}?`,
    description:
      'Every task on this sprint is done. Closing it stamps the ' +
      'wrap-up and moves the team on to the next cycle. You can still ' +
      'reopen tasks if you change your mind.',
  }
}

/** Names the tickets rather than counting them: "two tickets" sends
 *  the reader to the board to work out which, and the whole point of
 *  the banner is that they should not have to go looking. Past three
 *  the list stops being readable at a glance, so it caps. */
function _nameTickets(tasks: Task[]): string {
  const LIMIT = 3
  const named = tasks
    .slice(0, LIMIT)
    .map((task) => (task.github_pr_number ? `${task.code} (#${task.github_pr_number})` : task.code))
  const rest = tasks.length - named.length
  if (rest > 0) return `${named.join(', ')} and ${rest} more`

  const last = named.pop()
  if (!last) return ''
  return named.length === 0 ? last : `${named.join(', ')} and ${last}`
}

function _unmergedWork(tasks: Task[]): UnmergedWorkAction {
  const isOne = tasks.length === 1
  return {
    kind: 'unmerged-work',
    title: isOne ? 'One ticket is done but not merged' : `${tasks.length} tickets are done but not merged`,
    description:
      `${_nameTickets(tasks)} ${isOne ? 'is' : 'are'} marked done, but ` +
      `${isOne ? 'its' : 'their'} pull ${isOne ? 'request is' : 'requests are'} ` +
      'still open. The change only ships once merged: merge it from the ' +
      'ticket, or ask the agent to.',
    tasks,
  }
}
