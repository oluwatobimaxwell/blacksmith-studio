import { APP_STEP_KIND } from './app-step'
import { FLOW_STEP_KIND } from './flow-step'
import { GITHUB_STEP_KIND } from './github-step'
import { TESTING_STEP_KIND } from './testing-step'
import { TODO_STEP_KIND } from './todo-step'

/** One thing an agent did, as the backend numbered it. */
/** The kind of an artifact the agent wrote or changed: stored and sent as it was first spelled. */
export const ARTIFACT_STEP_KIND = 'artefact'

/** `said` for the agent's own words, `ask` for a question it put to the developer (its JSON), `plan` for a plan it
 *  presented (its JSON), `answer` for the developer's answer to either (its JSON), `permit` for a command
 *  it asked to run on the project's server (its JSON), `preview` for a step of getting the work showing in Previews (its
 *  JSON), `security` for findings the agent acted on (its JSON), `app` for work on a Studio app (its JSON), `flow` for a Flow ticket's
 *  part written or the ticket moved (its JSON), `github` for the card asking the developer to reconnect GitHub,
 *  `testing` for test cases written, the preview tried or a case marked (its JSON), `todo` for the agent's task list (its JSON),
 *  `suggestion` for what the developer might send next after a reply (the message itself), `step` otherwise. */
export const WORK_STEP_KINDS = [
  'step',
  'said',
  'ask',
  'plan',
  'planning',
  'answer',
  'permit',
  'connector',
  'preview',
  ARTIFACT_STEP_KIND,
  'security',
  APP_STEP_KIND,
  FLOW_STEP_KIND,
  GITHUB_STEP_KIND,
  TESTING_STEP_KIND,
  TODO_STEP_KIND,
  'suggestion',
] as const
export type WorkStepKind = (typeof WORK_STEP_KINDS)[number]

export interface WorkStep {
  /** Its place in the order, from the backend's own counter. */
  seq: number
  line: string
  kind?: WorkStepKind
  /** When it happened, ISO 8601. Missing on a step kept before steps were timed. */
  at?: string | null
  /** The tool call it was, which a command's output is kept under. Empty for anything else. */
  ref?: string
}

/** Matches the backend's cap for a run: enough to keep a whole run's steps, as its archive does. */
export const MAX_STEPS = 200

/**
 * The steps a page loaded and the steps the socket sent since, as one
 * list, ordered by number and without repeats. The two overlap, and
 * arrival order cannot settle the overlap on its own.
 */
export function mergeSteps(held: readonly WorkStep[], arriving: readonly WorkStep[]): WorkStep[] {
  const bySeq = new Map<number, WorkStep>()
  for (const step of [...arriving, ...held]) {
    if (step && step.line) bySeq.set(step.seq, step)
  }
  return [...bySeq.values()].sort((a, b) => a.seq - b.seq).slice(-MAX_STEPS)
}
