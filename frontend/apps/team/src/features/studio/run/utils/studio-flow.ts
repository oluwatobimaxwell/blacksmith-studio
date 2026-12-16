import type { PrStatus, Task } from '@blacksmith/api'
import type { PipelineStepState } from '@blacksmith/common'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { qaStageValue } from '@/shared/components/qa-checklist/utils'
import { designReviewValue } from '@/shared/utils'
import type { StudioPage } from '../../screen/utils/studio-pages'
import { LIVE_RUN_STATES } from '../../conversation/utils/live-run-states'

/** Whose move a stage is waiting on. */
export type FlowHolder = 'you' | 'teammate' | 'reviewer' | 'github'

/** One stage of a teammate's ticket, as the overview draws it. */
export interface FlowStep {
  key: 'build' | 'pr' | 'checks' | 'review' | 'qa' | 'design' | 'merge'
  label: string
  state: PipelineStepState
  /** Where it stands, in a few words: "#41 open", "3 of 5 passed". */
  value: string
  /** When the work is on this stage: what happens now, as an instruction ("Test the change"). */
  title: string
  /** And in a sentence, how. */
  hint: string
  holder: FlowHolder
  /** The studio page where this stage is done or read, when there is one. */
  page: StudioPage | null
  /** What to search the composer's quick actions for, to offer the ones that move this stage on; null when none do. */
  actionQuery: string | null
  /** Where it lives on GitHub. */
  href: string | null
}

export interface StudioFlowInput {
  task: Task
  runs: readonly { state: string }[]
  pr: PrStatus | null
  /** The ticket's test cases, and whether they decide when it closes. */
  qa: { gates: boolean; total: number; passed: number; failed: number }
  /** Why nobody reviews this ticket's code, or '' when the plan has review. */
  reviewBlockedReason: string
}

const PAGE_NAME: Record<StudioPage, string> = {
  review: 'the review comments',
  reviewer: 'the code review',
  changes: 'the changes',
  tests: 'the test cases',
  design: 'the design',
  code: 'the code',
  tickets: 'the tickets',
  artifacts: `the ${ARTIFACT_WORDS.docs}`,
  security: 'the threats',
  infrastructures: 'the environments',
  preview: 'the preview',
  origin: 'the chat it started from',
}

/** How a stage's value is coloured by where it stands. */
export const FLOW_VALUE_TONE: Record<PipelineStepState, string> = {
  done: 'ink.muted',
  active: 'ink',
  attention: 'warning',
  todo: 'ink.faint',
  skipped: 'ink.faint',
}

/** Who a stage waits on, as the overview says it. */
export const FLOW_HOLDER_LABEL: Record<FlowHolder, string> = {
  you: 'Your turn',
  teammate: 'Teammate',
  reviewer: 'Reviewer',
  github: 'GitHub',
}

/** The page a stage is done on, as a button names it: "the test cases". */
export function flowPageName(page: StudioPage): string {
  return PAGE_NAME[page]
}

import { FIX_CHECKS_QUERY } from './fix-checks-query'
import { reviewDraft, type FlowDraft as Draft } from '../../review/utils/review-stage'

/**
 * Every stage a teammate's ticket passes through, in order, with where each stands: the teammate builds it, opens the
 * pull request, CI checks it, the code is reviewed, a person tests it when QA applies, a person approves how it looks
 * when it needs a design review, and it merges, which closes the ticket. The first stage not yet behind it is the one the work is on; stages this ticket does not go through are left out.
 */
export function studioFlow({ task, runs, pr, qa, reviewBlockedReason }: StudioFlowInput): FlowStep[] {
  const isWorking = runs.some((run) => LIVE_RUN_STATES.includes(run.state))
  const hasPr = !!task.github_pr_url
  const isMerged = isPrMerged(task, pr)
  const checks = pr?.checks ?? []
  const failed = checks.filter((check) => check.result === 'failed').length
  const running = checks.filter((check) => check.result === 'running').length
  const review = task.latest_review_result
  const qaComplete = qa.total > 0 && qa.passed === qa.total
  const isDone = task.status === 'done'
  const design = task.design_review_result

  // A stage this ticket does not go through is null and left out: the list is the work it has, not every stage there is.
  const drafts: (Draft | null)[] = [
    isWorking
      ? {
          key: 'build',
          label: 'Build',
          standing: 'here',
          value: 'Working now',
          title: 'The agent is building it',
          hint: 'Watch it work in the chat, or tell it more while it goes.',
          holder: 'teammate',
          page: null,
          actionQuery: null,
          href: task.github_branch_url || null,
        }
      : {
          key: 'build',
          label: 'Build',
          standing: task.github_branch ? 'done' : 'ahead',
          value: task.github_branch ? `On ${task.github_branch}` : 'Not started',
          title: 'Tell the agent what to build',
          hint: "Pick how to start, or describe the change in the chat; every change is pushed to the ticket's branch.",
          holder: 'you',
          page: null,
          actionQuery: '',
          href: task.github_branch_url || null,
        },
    {
      key: 'pr',
      label: 'Pull request',
      standing: hasPr ? 'done' : 'ahead',
      value: hasPr ? `#${task.github_pr_number}${isMerged ? ' merged' : ' open'}` : 'Not opened',
      title: 'Open the pull request',
      hint: 'When the change is ready, ask the agent to open it.',
      holder: 'you',
      page: null,
      actionQuery: 'pull request',
      href: task.github_pr_url || null,
    },
    hasPr && !checks.length
      ? null
      : {
          key: 'checks',
          label: 'CI checks',
          href: null,
          page: null,
          actionQuery: failed ? FIX_CHECKS_QUERY : null,
          standing: !hasPr ? 'ahead' : failed ? 'stuck' : running ? 'here' : 'done',
          value: !hasPr
            ? 'After the pull request'
            : failed
              ? `${failed} didn't pass`
              : running
                ? `${running} running`
                : checks.length
                  ? `All ${checks.length} passed`
                  : 'None on this repository',
          title: failed ? 'Fix the failing checks' : 'CI is checking the change',
          hint: failed ? 'Ask the agent to fix them.' : 'Nothing to do until GitHub finishes.',
          holder: failed ? 'you' : 'github',
        },
    reviewDraft(review, reviewBlockedReason),
    qa.gates
      ? {
          key: 'qa',
          label: 'QA',
          page: 'tests',
          href: null,
          value: qaStageValue(qa),
          holder: 'you',
          actionQuery: qa.total ? null : 'test cases',
          standing: qaComplete ? 'done' : qa.failed ? 'stuck' : 'ahead',
          title: !qa.total ? 'Write the test cases' : qa.failed ? 'Send the failures back' : 'Test the change',
          hint: !qa.total
            ? 'Have the test cases written, then run each one.'
            : qa.failed
              ? 'Send the failed cases back to the agent to fix.'
              : 'Run each test case and mark whether it works.',
        }
      : null,
    task.design_review_required
      ? {
          key: 'design',
          label: 'Design review',
          page: 'design',
          href: null,
          holder: 'you',
          actionQuery: null,
          standing: design === 'approved' ? 'done' : design === 'changes_requested' ? 'stuck' : 'ahead',
          value: designReviewValue(design),
          title: design === 'changes_requested' ? 'Review the design again' : 'Review the design',
          hint:
            design === 'changes_requested'
              ? 'Once the agent has made the changes you asked for, look again and approve it or ask for more.'
              : 'Look at how the change looks, then approve it or ask for changes.',
        }
      : null,
    // A ticket closed with no pull request has nothing to merge.
    !hasPr && isDone
      ? null
      : {
          key: 'merge',
          label: 'Merge',
          standing: isMerged ? 'done' : 'ahead',
          value: isMerged ? 'Merged' : 'Not merged',
          title: 'Merge the pull request',
          hint: 'Everything before this has passed. Merging ships the change into the base branch and closes the ticket; the agent can merge it too.',
          holder: 'you',
          page: null,
          actionQuery: 'merge',
          href: isMerged ? task.github_pr_url || null : null,
        },
  ]

  const stages = drafts.filter((draft): draft is Draft => draft !== null)
  // The first stage that is not behind the work is where it stands: ringed, or flagged when something went wrong.
  const current = stages.findIndex((draft) => draft.standing !== 'done')
  return stages.map(({ standing, ...draft }, index) => ({
    ...draft,
    state: standing === 'done' ? 'done' : standing === 'stuck' ? 'attention' : index === current ? 'active' : 'todo',
  }))
}

/** The ticket's pull request has merged, as the live pull request or the ticket last said. */
export function isPrMerged(task: Pick<Task, 'pull_request_status'>, pr: Pick<PrStatus, 'status'> | null): boolean {
  return pr?.status === 'merged' || task.pull_request_status === 'merged'
}

/** What the Now card says once every stage is behind the work: merged too, when there was a pull request to merge. */
export function flowDoneText(steps: readonly FlowStep[]): string {
  return steps.some((step) => step.key === 'merge') ? 'Merged. Nothing left to do.' : 'Closed. Nothing left to do.'
}

/** Where the work is in its flow: the stage it is on (null once every stage is behind it), and how many are done. */
export function flowProgress(steps: readonly FlowStep[]) {
  const current = steps.find((step) => step.state === 'active' || step.state === 'attention') ?? null
  return {
    current,
    position: current ? steps.indexOf(current) + 1 : steps.length,
    total: steps.length,
    done: steps.filter((step) => step.state === 'done').length,
  }
}
