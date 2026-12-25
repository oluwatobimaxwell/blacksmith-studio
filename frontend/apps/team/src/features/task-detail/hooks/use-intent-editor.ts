import { useState } from 'react'
import type { Task } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useWriteFlowDraft } from '@/api/hooks/flow'

/** Writing a Flow ticket's intent by hand while it is in Plan: the text staged until saved. Saving takes back an
 *  approval it had. */
export function useIntentEditor(task: Task, saved: string, canEdit: boolean) {
  const toast = useToast()
  const write = useWriteFlowDraft(task.id)
  const [draft, setDraft] = useState<string | null>(null)
  const isEditing = draft !== null
  return {
    canEdit: canEdit && task.status === 'plan',
    isEditing,
    value: draft ?? '',
    setValue: setDraft,
    start: () => setDraft(saved),
    cancel: () => setDraft(null),
    isSaving: write.isPending,
    canSave: isEditing && draft.trim() !== '' && draft.trim() !== saved.trim(),
    save: () =>
      draft !== null &&
      write.mutate(
        { path: { task_id: task.id, part: 'intent' }, body: { text: draft } },
        {
          onSuccess: () => setDraft(null),
          onError: (error) =>
            toast({ intent: 'danger', title: "Couldn't save the intent", description: error.message }),
        },
      ),
  }
}

export type IntentEditor = ReturnType<typeof useIntentEditor>
