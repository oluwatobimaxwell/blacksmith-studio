import type { TaskRun } from '@blacksmith/api'
import { mergeSteps, type WorkStepKind } from '@blacksmith/common'
import { asSteps } from './as-steps'

/** A run's state only moves forward, so the copy further along is the newer one. */
const PROGRESS: Record<string, number> = { queued: 0, running: 1 }
const progressOf = (run: TaskRun) => PROGRESS[run.state] ?? 2

/** A ticket's runs with `run` as the socket last described it, added when it
 *  is new. A late copy of a run already further along is ignored. Oldest first. */
export function withRun(runs: readonly TaskRun[] | undefined, run: TaskRun): TaskRun[] {
  const held = runs?.find((each) => each.id === run.id)
  if (held && progressOf(run) < progressOf(held)) return [...(runs ?? [])]
  const others = (runs ?? []).filter((each) => each.id !== run.id)
  return [...others, run].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

/** A ticket's runs with one more step on the run it belongs to. A step for a
 *  run not held yet waits for that run's own event. */
export function withStep(
  runs: readonly TaskRun[] | undefined,
  runId: string,
  step: { seq: number; line: string; kind?: WorkStepKind; at?: string | null; ref?: string },
): TaskRun[] | undefined {
  if (!runs?.some((run) => run.id === runId)) return runs as TaskRun[] | undefined
  return runs.map((run) =>
    run.id === runId
      ? {
          ...run,
          steps: mergeSteps(asSteps(run.steps), [
            { seq: step.seq, line: step.line, kind: step.kind ?? 'step', at: step.at ?? null, ref: step.ref ?? '' },
          ]),
        }
      : run,
  )
}
