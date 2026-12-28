export type PipelineStepKey =
  | 'branch'
  | 'implementing'
  | 'pr'
  | 'review'
  | 'walkthrough'
  | 'qa'
  | 'design'
  | 'acceptance'
  | 'done'
  // A Flow ticket's stages.
  | 'backlog'
  | 'plan'
  | 'specs'
  | 'build'
  | 'test'
  | 'deploy'
  | 'maintain'

/** Who a step is waiting on, drawn under its label. */
export interface PipelineStepHolder {
  name: string
  avatarUrl?: string | null
}

export type PipelineStepState =
  /** Behind them. */
  | 'done'
  /** Where the task is right now. */
  | 'active'
  /** Where it is right now, and something is wrong with it. */
  | 'attention'
  /** Ahead of them. */
  | 'todo'
  /** The task closed without passing through here. */
  | 'skipped'

export interface PipelineStep {
  key: PipelineStepKey
  label: string
  /** The concrete thing at this step — a branch name, `#4`, a verdict.
   *  Null until it exists. */
  value: string | null
  /** What to show in place of a value. Never a blank cell. */
  placeholder: string
  state: PipelineStepState
  /** Plain English, for someone meeting the word for the first time. */
  meaning: string
  /** Something is happening on the server right now — drives the dot. */
  isLive: boolean
  /** Semantic colour for the marker and value. */
  tone: string
  /** Where the value lives on GitHub, when it lives anywhere. */
  href: string | null
  /** Who the step is waiting on, on a route where that changes hands. */
  holder?: PipelineStepHolder | null
  /** Not open to them at all (the plan leaves it out), as against just
   *  not reached: the step's name is struck through. */
  isUnavailable?: boolean
}

/** The one thing to do next. `A` is the app's own set of actions; the
 *  strip only hands them back through `onRun`. */
export interface WorkstripNextStep<A extends string = string> {
  /** One line, imperative. What to do, not what is true. */
  title: string
  /** Why, in a sentence someone in their first month can act on. Empty
   *  when the title carries the whole thing. */
  body: string
  action: A | null
  actionLabel: string
  /** A second way forward beside the first, kept reachable whatever the
   *  step says to do. */
  secondaryAction?: A | null
  secondaryLabel?: string
  /** Something went wrong on our side rather than theirs. Changes the
   *  tone so our outage does not read as their mistake. */
  isOurFault: boolean
  /** A hold the reader should not miss, such as work waiting on its
   *  sprint's kickoff. Set on a warm background like `isOurFault`. */
  isAttention?: boolean
}
