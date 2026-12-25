import { type ReactNode } from 'react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import { TaskStatusEnum, type Task } from '@blacksmith/api'
import { useIsUnderReview } from '@/api/hooks/github'
import { taskTarget, useChatQa } from '@/api/hooks/chat'
import { useRunDrawer } from '@/shared/components/run-drawer'
import { useCurrentProject } from '@/shared/hooks'
import { isGithubConnected, THE_AGENT, THE_REVIEWER } from '@/shared/utils'
import {
  derivePipeline,
  reviewBlockedReason,
  deriveNextStep,
  deriveTeammateStep,
  flowDraftStep,
  FLOW_BEFORE_CODE,
  flowStageStep,
  promptsTeammate,
  type NextStep,
  type NextStepAction,
  type PipelineStep,
  type PipelineStepKey,
  STEP_SPEAKERS,
  type SpeakerMark,
} from '../utils'
import { useBranchConnection } from './use-branch-connection'
import type { FlowDraftApproval } from './use-flow-draft-approval'
import { usePrConnection } from './use-pr-connection'
import { useOpenTaskStudio } from './use-open-task-studio'
import { stepInChat, type TaskChat } from '../utils/task-chat'
import { useReviewRequest } from '@blacksmith/common/review-request'

interface UseTaskProgressArgs {
  task: Task
  projectId: string
  isReadOnly: boolean
  onChangeStatus: (status: TaskStatusEnum) => void
  /** Shown beside another chat: the way the ticket goes into that one, in place of opening its own studio. */
  chat?: TaskChat
  /** On Flow: the part waiting for approval, which is the next step while there is one. */
  drafts?: FlowDraftApproval
}

interface TaskProgress {
  /** The ticket's development facts, branch to done, each with its value. */
  steps: PipelineStep[]
  /** The one thing to do next, or null on a closed ticket. */
  nextStep: NextStep | null
  /** Whose words the next step is in: the copy is in the first person, so it needs a mark and a name over it. The
   *  reviewer while the step is about its review, the agent otherwise; none for a Flow stage that only waits. */
  speaker: SpeakerMark | null
  /** Overflow menu per step, for the steps that own something editable. */
  menus: Partial<Record<PipelineStepKey, ActionMenuItem[]>>
  /** Runs the next step's button. */
  run: (action: NextStepAction) => void
  /** Every modal the actions open, rendered once. */
  dialogs: ReactNode
  /** Nobody is writing it yet and a teammate could: the prompt to put one on it shows under the next step. */
  promptsTeammate: boolean
  /** Opens the ticket's work studio, or puts it in the chat beside it. */
  openStudio: () => void
}

/**
 * Where the ticket stands and what to do about it, read off one snapshot of its facts, so the development rows and the
 * status band cannot disagree about whether a review is running.
 */
export function useTaskProgress({
  task,
  projectId,
  isReadOnly,
  onChangeStatus,
  chat,
  drafts,
}: UseTaskProgressArgs): TaskProgress {
  const { project } = useCurrentProject()

  // One snapshot drives the rows and the band, so a review running
  // right now suppresses the stored verdict from the last round.
  const isUnderReview = useIsUnderReview(projectId, task.github_pr_number)

  const branch = useBranchConnection({ task, isReadOnly })
  const pr = usePrConnection({ task, isReadOnly })
  const reviewRequest = useReviewRequest({ task, reviewerName: THE_REVIEWER.name })

  const openOwnStudio = useOpenTaskStudio(task)
  const toStudio = chat?.add ?? openOwnStudio

  const run = (action: NextStepAction) => {
    switch (action) {
      case 'create-branch':
        return branch.open()
      case 'open-pr':
        return pr.open()
      case 'move-to-done':
        return onChangeStatus(TaskStatusEnum.DONE)
      case 'move-to-plan':
        return onChangeStatus(TaskStatusEnum.PLAN)
      case 'request-review':
        return reviewRequest.open()
      case 'open-run-studio':
        return toStudio()
      case 'approve-draft':
        return drafts?.approve()
    }
  }

  const working = useRunDrawer()
  const { checklist } = useChatQa(taskTarget(task.id), { enabled: !!task.assignee_agent_slug })
  // Whether the cases decide when the ticket closes is the server's answer, not worked out again here.
  const qa = checklist?.gates
    ? { total: checklist.total, passed: checklist.passed, failed: checklist.failed, left: checklist.left }
    : null
  const teammateStep = task.assignee_agent_slug
    ? deriveTeammateStep({
        task,
        isGithubConnected: isGithubConnected(project),
        isUnderReview,
        isReadOnly,
        liveRun: working?.runs.forTask(task.id) ?? null,
        qa,
      })
    : null

  // On Flow, a part waiting for approval in Plan or Specs is the next step before anything the teammate has.
  const draftStep = drafts?.awaited ? flowDraftStep(drafts.awaited, drafts.canApprove) : null
  // Before Build a Flow ticket has no code: its stage says what it waits for, never a branch or a teammate.
  const beforeCode = !!drafts?.isFlow && FLOW_BEFORE_CODE.includes(task.status)
  const stageStep = draftStep ?? (beforeCode ? flowStageStep(task, isReadOnly) : null)

  return {
    promptsTeammate: !beforeCode && promptsTeammate(task, !!project?.allows_ai_teammates, isReadOnly),
    openStudio: toStudio,
    steps: derivePipeline({
      task,
      isUnderReview,
      prState: pr.state,
      isReadOnly,
      reviewBlockedReason: reviewBlockedReason(task),
      qa,
    }),
    // A ticket somebody else is writing gets the other derivation
    // entirely. `deriveNextStep` is the EM instructing the person who
    // will do the work, and almost none of it survives a reader who
    // is not going to.
    nextStep: stepInChat(
      stageStep ??
        (beforeCode ? null : teammateStep) ??
        (beforeCode || task.assignee_agent_slug
          ? null
          : deriveNextStep({
              task,
              isGithubConnected: isGithubConnected(project),
              isUnderReview,
              isReadOnly,
              reviewBlockedReason: reviewBlockedReason(task),
            })),
      chat,
    ),
    speaker:
      beforeCode && !draftStep ? null : teammateStep && !stageStep ? STEP_SPEAKERS[teammateStep.speaker] : THE_AGENT,
    menus: { branch: branch.items, pr: pr.items },
    run,
    dialogs: (
      <>
        {branch.dialogs}
        {pr.dialogs}
        {reviewRequest.dialog}
      </>
    ),
  }
}
