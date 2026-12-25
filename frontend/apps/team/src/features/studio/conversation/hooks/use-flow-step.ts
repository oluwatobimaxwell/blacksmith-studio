import { flowStepAnswer, type FlowStep } from '@blacksmith/common'
import { useToast } from '@blacksmith/ui-kit'
import { useApproveFlowDraft, useFlowDrafts } from '@/api/hooks/flow'
import type { StudioPreviewSteps } from './use-studio-preview-steps'
import { useToolAnswer } from './use-tool-answer'

interface Args {
  chat: StudioPreviewSteps
  runId: string
  callRef: string
  step: FlowStep
  isRunLive: boolean
}

/** A Flow tool call in the chat: whether it went through and why not, and for a part written, the part as it stands
 *  now with the way to approve it. */
export function useFlowStep({ chat, runId, callRef, step, isRunLive }: Args) {
  const toast = useToast()
  const { text, isWaiting } = useToolAnswer({
    projectId: chat.projectId,
    target: chat.target,
    runId,
    ref: callRef,
    isRunLive,
  })
  const answer = flowStepAnswer(text)
  const isDraft = step.tool === 'write_ticket_draft'
  const drafts = useFlowDrafts(chat.projectId, step.taskId, isDraft && answer?.ok === true)
  const approve = useApproveFlowDraft(step.taskId)
  const draft = drafts.data?.find((each) => each.part === step.part)

  return {
    isWaiting,
    ok: answer?.ok ?? true,
    refusal: answer?.ok === false ? answer.message : '',
    draft: isDraft && answer?.ok ? draft : undefined,
    isApproving: approve.isPending,
    approve: () =>
      draft &&
      approve.mutate(
        { path: { task_id: step.taskId, part: draft.part } },
        {
          onError: (error) =>
            toast({ intent: 'danger', title: `Couldn't approve the ${draft.part}`, description: error.message }),
        },
      ),
  }
}

export type FlowStepState = ReturnType<typeof useFlowStep>
