import type { ActiveRun, RunState } from '../queries/tasks'
import { runKindLabel } from './run-kind-label'

interface StateCopy {
  /** The drawer has a line to itself and says the whole thing. */
  label: string
  /** The bar is borrowing room from a name and a ticket, so it gets
   *  the one word that distinguishes the states. */
  short: string
  detail: string
}

/** What each state means, in the reader's terms rather than ours. */
export const RUN_STATE_COPY: Record<RunState, StateCopy> = {
  queued: {
    label: 'Waiting to start',
    short: 'Queued',
    detail: 'Accepted. It begins as soon as there is room to run it.',
  },
  running: {
    label: 'Working on the ticket',
    short: 'Working',
    detail: 'Reading the codebase and making the change.',
  },
}

/** Whether a teammate is at work on it now: running, with its sandbox up.
 *  A container still starting is not work anybody can watch yet. */
export function isRunWorking(run: ActiveRun): boolean {
  return run.state === 'running' && run.sandboxState === 'ready'
}

/**
 * The same run, told with what the container is doing folded in.
 *
 * A run reads `running` from the moment a worker picks it up, and the
 * first half minute of that is a container starting rather than
 * anybody working on anything. Saying "working on the ticket" through
 * it is a small lie that costs the reader the one moment they might
 * have wanted to know about.
 */
export function runStateCopy(run: ActiveRun): StateCopy {
  if (run.state === 'running' && run.sandboxState !== 'ready') {
    return {
      label: 'Starting up',
      short: 'Starting',
      detail: 'Bringing up a sandbox and taking a copy of the code.',
    }
  }
  if (run.state === 'running') return { ...RUN_STATE_COPY.running, label: runKindLabel(run.kind) }
  return RUN_STATE_COPY[run.state]
}
