import type { StepSpec } from '../ledger/ticket-chat'
import type { Beat } from './play'
import { pushOutput, pushTaskWork, pushTyping } from './server-events'
import { wordBeats } from './word-beats'

/** How long between one tool step and the next. */
const STEP_MS = 650
/** How long between one line of a command's output and the next. */
const LINE_MS = 140

/** Whose chat a run is in: a ticket's, or a project session's with no ticket. */
export type RunOwner = { task_id: string } | { task_id: null; session_id: string }

/** What a step sets off, and how long its answer waits on it: a deploy running to its end. */
export interface StepWait {
  start: () => void
  ms: number
}

interface Run {
  runId: string
  owner: RunOwner
}

/** One run's steps as a scene plays them: what it says written out word by word, each tool step in turn, and a
 *  command's output streaming line by line before its next step. Each step is stamped when it is sent, into `stamps`
 *  by its place, for the run as it ends. A step that `waits` names by its call sets that off and waits for it. */
export function turnBeats(
  run: Run,
  steps: readonly StepSpec[],
  outputs: Record<string, string>,
  stamps: string[],
  waits: Record<string, StepWait> = {},
): Beat[] {
  const ids = { run_id: run.runId, ...run.owner }
  const step = (spec: StepSpec, seq: number): Beat[] => {
    const event = () => {
      stamps[seq - 1] = new Date().toISOString()
      pushTaskWork({
        action: 'step',
        ...ids,
        line: spec.line,
        seq,
        kind: spec.kind ?? 'step',
        ref: spec.ref ?? '',
        at: stamps[seq - 1],
      })
    }
    if (spec.kind === 'said') {
      return [
        ...wordBeats(spec.line, (text) => pushTyping({ action: 'typing', ...ids, text })),
        [300, event],
        [0, () => pushTyping({ action: 'typing', ...ids, text: '' })],
      ]
    }
    const output = spec.ref ? outputs[spec.ref] : undefined
    if (!output || !spec.ref) return [[STEP_MS, event]]
    const wait = waits[spec.ref]
    const lines = output.split('\n')
    return [
      [STEP_MS, event],
      ...(wait
        ? ([
            [0, wait.start],
            [wait.ms, () => {}],
          ] satisfies Beat[])
        : []),
      ...lines.map((_, index): Beat => [
        LINE_MS,
        () =>
          pushOutput({
            action: 'output',
            ...ids,
            ref: spec.ref,
            text: lines.slice(0, index + 1).join('\n'),
            whole: index === lines.length - 1,
          }),
      ]),
    ]
  }
  return steps.flatMap((spec, index) => step(spec, index + 1))
}
