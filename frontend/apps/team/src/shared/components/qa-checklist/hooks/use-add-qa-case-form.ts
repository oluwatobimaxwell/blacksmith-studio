import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { useAddQaCase, type ChatTarget } from '@/api/hooks/chat'

export interface NewQaCase {
  title: string
  steps: string
  expected: string
}

const EMPTY: NewQaCase = { title: '', steps: '', expected: '' }

/** A person writing a test case of their own onto the ticket's or the chat's checklist: the draft, kept until it is
 *  saved or given up, and `onDone` told either way. */
export function useAddQaCaseForm(target: ChatTarget, onDone: () => void) {
  const toast = useToast()
  const add = useAddQaCase(target)
  const [draft, setDraft] = useState<NewQaCase>(EMPTY)
  const done = () => {
    setDraft(EMPTY)
    onDone()
  }

  return {
    draft,
    isSaving: add.isPending,
    change: (field: keyof NewQaCase, value: string) => setDraft((was) => ({ ...was, [field]: value })),
    canSave: draft.title.trim().length > 0 && !add.isPending,
    cancel: done,
    save: () =>
      add.mutate(draft, {
        onSuccess: done,
        onError: (error: Error) =>
          toast({ intent: 'danger', title: 'Could not add the test case', description: error.message }),
      }),
  }
}
