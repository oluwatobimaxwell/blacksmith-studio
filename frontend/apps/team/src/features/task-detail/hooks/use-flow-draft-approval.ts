import type { Task } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useApproveFlowDraft, useFlowDrafts } from '@/api/hooks/flow'
import { useCurrentProject } from '@/shared/hooks'
import { draftOfStage } from '@/shared/utils'
import { useIntentEditor } from './use-intent-editor'

/** On a Flow ticket: its intent, its editor, and the part its stage waits to have approved, with the way to approve
 *  it. */
export function useFlowDraftApproval(task: Task, isReadOnly: boolean) {
  const toast = useToast()
  const { projectId, project } = useCurrentProject()
  const isFlow = project?.is_flow === true
  const drafts = useFlowDrafts(projectId, task.id, isFlow)
  const approve = useApproveFlowDraft(task.id)

  const all = drafts.data ?? []
  const awaited = draftOfStage(all, task.status)
  const intent = all.find((draft) => draft.part === 'intent')
  const editor = useIntentEditor(task, intent?.text ?? '', !isReadOnly)
  return {
    editor,
    isFlow,
    /** Every part written for it so far, approved or not. */
    drafts: all,
    intent: intent?.text ? intent : undefined,
    /** The intent has a place above the brief: written, or the person may write it. */
    showsIntent: isFlow && (!!intent?.text || editor.canEdit),
    awaited: awaited && !awaited.approved_at ? awaited : undefined,
    canApprove: !isReadOnly && !!awaited?.text,
    approve: () =>
      awaited &&
      approve.mutate(
        { path: { task_id: task.id, part: awaited.part } },
        {
          onError: (error) =>
            toast({ intent: 'danger', title: `Couldn't approve the ${awaited.part}`, description: error.message }),
        },
      ),
  }
}

export type FlowDraftApproval = ReturnType<typeof useFlowDraftApproval>
