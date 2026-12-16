import { LatestReviewResultEnum, TaskStatusEnum, type Task } from '@blacksmith/api'
import { designReviewValue, REVIEW_RESULT_META, TASK_STATUS_META } from '@/shared/utils'
import type { PipelineStep, PipelineStepKey, PipelineStepState } from '@blacksmith/common'
import { qaStageValue } from '@/shared/components/qa-checklist/utils'

export type { PipelineStep, PipelineStepKey, PipelineStepState }

export type PrState = 'open' | 'closed' | 'merged' | 'draft' | 'unknown'

interface DerivePipelineInput {
  task: Task
  /** A review is running right now. Beats the stored verdict, which
   *  belongs to the previous round. */
  isUnderReview: boolean
  /** GitHub's view of the PR, when we have fetched it. */
  prState: PrState
  /** Archived sprint — the work is closed to them. */
  isReadOnly: boolean
  /** Why nobody reviews this ticket: the plan has no code review. Empty
   *  when it does. Review then reads as not on the plan, and Done is the
   *  next step once the PR is up. */
  reviewBlockedReason?: string
  /** The ticket's test cases, when QA decides when it closes: QA is on, or
   *  somebody wrote one. Null otherwise, and there is no QA step. */
  qa?: QaProgress | null
}

export interface QaProgress {
  total: number
  passed: number
  failed: number
  left: number
}

const PR_STATE_LABEL: Record<PrState, string> = {
  open: 'Open',
  closed: 'Closed',
  merged: 'Merged',
  draft: 'Draft',
  unknown: '',
}

function step(over: Partial<PipelineStep> & Pick<PipelineStep, 'key' | 'label'>): PipelineStep {
  return {
    value: null,
    placeholder: '—',
    state: 'todo',
    meaning: '',
    isLive: false,
    tone: 'accent',
    href: null,
    ...over,
  }
}

/**
 * The four steps every task walks: branch → pull request → review →
 * done.
 *
 * The page has always held each of these facts and never drawn the
 * shape they make. An apprentice in their first months does not yet
 * carry the loop in their head, so a page that reports four separate
 * true things asks them to infer the workflow from its parts — and the
 * commonest failure was reaching for Done and being refused by a gate
 * they could not see coming.
 *
 * Drawing it costs nothing new: every value below was already on the
 * page, in a header chip and three rail sections.
 *
 * A closed task never shows an `active` step. Once it is Done or
 * Cancelled — or the sprint is archived and the work is shut to them —
 * there is nothing to do next, and a lit step reads as unfinished
 * business that does not exist.
 */
export function derivePipeline({
  task,
  isUnderReview,
  prState,
  isReadOnly,
  reviewBlockedReason = '',
  qa = null,
}: DerivePipelineInput): PipelineStep[] {
  const isClosed = task.status === TaskStatusEnum.DONE || task.status === TaskStatusEnum.CANCELLED || isReadOnly

  const branch = step({
    key: 'branch',
    label: 'Branch',
    value: task.github_branch || null,
    placeholder: 'Not cut yet',
    state: task.github_branch ? 'done' : pending(isClosed, 'active'),
    href: task.github_branch_url,
    meaning: 'Your own line of the repository. Everything you write for this ' + 'task lives on it until it is merged.',
  })

  // Finished work whose code never landed: accepting closes the ticket
  // and the merge is its own step after, so the ticket saying "Done"
  // beside an open pull request is worth saying here rather than only
  // on the board.
  const isUnmerged =
    task.status === TaskStatusEnum.DONE && !!task.github_pr_url && prState !== 'merged' && prState !== 'unknown'

  const prLabel = (() => {
    if (!task.github_pr_url) return null
    const number = task.github_pr_number ? `#${task.github_pr_number}` : 'Linked'
    // No separator, and the board's own word for the state. The
    // column truncates a shade past twelve monospace characters, and
    // a warning clipped to "Unmerg…" is worse than no warning — so
    // this is the longest phrasing that survives it whole.
    if (isUnmerged) return `${number} unmerged`
    const state = PR_STATE_LABEL[prState]
    return state ? `${number} · ${state}` : number
  })()

  const pr = step({
    key: 'pr',
    label: 'Pull request',
    value: prLabel,
    placeholder: 'Not opened yet',
    // `attention` rather than `done`: the node is complete in the
    // sense that a PR exists, and unfinished in the sense that
    // matters. The step's own menu already offers "Open in GitHub",
    // which is the whole of what to do about it.
    state: isUnmerged
      ? 'attention'
      : task.github_pr_url
        ? 'done'
        : pending(isClosed, task.github_branch ? 'active' : 'todo'),
    // Spread conditionally: `step()` defaults the tone to `accent`,
    // and an explicit `undefined` in the override object wins over a
    // default rather than falling back to it.
    ...(isUnmerged ? { tone: 'warning' } : {}),
    href: task.github_pr_url,
    meaning: 'How you hand the work over. Opening one is how you ask for a ' + 'review — nobody reads a branch.',
  })

  // A plan without code review: nobody reads the PR, so the review
  // reads as not on the plan and the PR leads to Done.
  // A verdict already on the ticket, from before, still shows.
  if (reviewBlockedReason && !task.latest_review_result) {
    const isReady = !!task.github_pr_url
    return [
      branch,
      pr,
      step({
        key: 'review',
        label: 'Review',
        placeholder: 'Not on your plan',
        state: 'skipped',
        meaning: reviewBlockedReason,
        isUnavailable: true,
      }),
      ...(qa ? [deriveQaStep({ task, isClosed, qa, isReached: isReady })] : []),
      ...(task.design_review_required
        ? [deriveDesignStep({ task, isClosed, isReached: isReady && !isHeldByQa(qa) })]
        : []),
      deriveDoneStep({ task, isClosed, isReady, isHeld: isHeldByQa(qa) || isHeldByDesign(task) }),
    ]
  }

  const isApproved = task.latest_review_result === LatestReviewResultEnum.APPROVED
  return [
    branch,
    pr,
    deriveReviewStep({ task, isUnderReview, isClosed }),
    ...(qa ? [deriveQaStep({ task, isClosed, qa, isReached: isApproved })] : []),
    ...(task.design_review_required
      ? [deriveDesignStep({ task, isClosed, isReached: isApproved && !isHeldByQa(qa) })]
      : []),
    deriveDoneStep({ task, isClosed, isHeld: isHeldByQa(qa) || isHeldByDesign(task) }),
  ]
}

/** Whether the test cases still stand between the ticket and Done: none written, or some not passed. */
function isHeldByQa(qa: QaProgress | null): boolean {
  return !!qa && (qa.total === 0 || qa.left > 0)
}

const QA_MEANING =
  'A person tries the change and marks every test case. Nothing merges or closes until every case has passed.'

/**
 * Between approval and Done: a person testing the work, not the code being read. It only lights up once the review
 * passed, since testing a change that is about to be redone wastes the tester's time.
 */
function deriveQaStep({
  task,
  isClosed,
  qa,
  isReached,
}: StepInput & { qa: QaProgress; isReached: boolean }): PipelineStep {
  const base = { key: 'qa' as const, label: 'QA', meaning: QA_MEANING, value: qaStageValue(qa) }
  const isComplete = qa.total > 0 && !qa.left

  if (task.status === TaskStatusEnum.DONE && isComplete) return step({ ...base, state: 'done' })
  if (isClosed || !isReached) {
    return step({
      ...base,
      value: qa.total ? base.value : null,
      placeholder: 'After review',
      state: pending(isClosed, 'todo'),
    })
  }
  if (qa.failed) return step({ ...base, state: 'attention', tone: 'warning' })
  return step({ ...base, state: isComplete ? 'done' : 'active' })
}

/** Whether the ticket's design still stands between it and Done: it needs a review and it is not approved. */
function isHeldByDesign(task: Task): boolean {
  return task.design_review_required && task.design_review_result !== 'approved'
}

const DESIGN_MEANING =
  'A person looks at how the change looks and approves it or asks for changes. The ticket closes once it is approved.'

/** After QA: a person approving how the change looks, on a ticket that needs it. It lights up once QA is behind it. */
function deriveDesignStep({ task, isClosed, isReached }: StepInput & { isReached: boolean }): PipelineStep {
  const base = { key: 'design' as const, label: 'Design', meaning: DESIGN_MEANING }
  const value = designReviewValue(task.design_review_result)
  if (task.design_review_result === 'approved') return step({ ...base, value, state: 'done' })
  if (isClosed || !isReached) return step({ ...base, placeholder: 'After QA', state: pending(isClosed, 'todo') })
  if (task.design_review_result === 'changes_requested') {
    return step({ ...base, value, state: 'attention', tone: 'warning' })
  }
  return step({ ...base, value, state: 'active' })
}

/** On a closed task, anything not reached is history, not a to-do. */
function pending(isClosed: boolean, state: PipelineStepState): PipelineStepState {
  return isClosed ? 'skipped' : state
}

interface StepInput {
  task: Task
  isClosed: boolean
}

/**
 * The last node. Its glosses come from `TASK_STATUS_META` rather than
 * being restated here — the status menu and the board lanes read the
 * same two sentences, and three copies would drift on the first edit.
 */
function deriveDoneStep({
  task,
  isClosed,
  isReady,
  isHeld = false,
}: StepInput & { isReady?: boolean; isHeld?: boolean }): PipelineStep {
  const base = { key: 'done' as const, label: 'Done', placeholder: 'Not yet' }

  if (task.status === TaskStatusEnum.DONE) {
    return step({
      ...base,
      value: 'Closed out',
      state: 'done',
      meaning: TASK_STATUS_META.done.meaning,
    })
  }

  if (task.status === TaskStatusEnum.CANCELLED) {
    return step({
      ...base,
      value: 'Cancelled',
      state: 'skipped',
      meaning: TASK_STATUS_META.cancelled.meaning,
    })
  }

  const isApproved = task.latest_review_result === LatestReviewResultEnum.APPROVED
  return step({
    ...base,
    state: pending(isClosed, (isApproved || isReady) && !isHeld ? 'active' : 'todo'),
    meaning: TASK_STATUS_META.done.meaning,
  })
}

interface ReviewStepInput extends StepInput {
  isUnderReview: boolean
}

/**
 * The step the whole page turns on, so it gets its own function.
 *
 * `incomplete` is the one that has to be right: it is not a pass and
 * it is not in-flight — the reviewer fell over and nothing was read.
 * It borrows neither the approval wording nor the waiting one, or the
 * apprentice waits for a verdict that is never coming.
 */
function deriveReviewStep({ task, isUnderReview, isClosed }: ReviewStepInput): PipelineStep {
  const base = { key: 'review' as const, label: 'Review' }

  if (isUnderReview && !isClosed) {
    return step({
      ...base,
      value: 'Reading it now',
      state: 'active',
      isLive: true,
      meaning: REVIEW_RESULT_META.pending.meaning,
    })
  }

  const result = task.latest_review_result
  const meta = result ? REVIEW_RESULT_META[result] : undefined
  if (meta) {
    const state =
      result === LatestReviewResultEnum.APPROVED
        ? 'done'
        : pending(isClosed, meta.isActionable ? 'attention' : 'active')
    return step({
      ...base,
      value: meta.label,
      state,
      isLive: result === LatestReviewResultEnum.PENDING && !isClosed,
      // Only the node the reader is standing on borrows the verdict's
      // tone. A node already behind them is toned by the pipeline, so a
      // finished run reads as one object rather than four verdicts.
      tone: state === 'attention' || state === 'active' ? meta.tone : 'accent',
      meaning: meta.meaning,
    })
  }

  return step({
    ...base,
    placeholder: task.github_pr_url ? 'Not started' : 'Not requested yet',
    state: pending(isClosed, task.status === TaskStatusEnum.IN_REVIEW ? 'active' : 'todo'),
    meaning:
      'A senior engineer reads the pull request and either passes it ' +
      'or leaves you notes. Nothing reaches Done without it.',
  })
}
