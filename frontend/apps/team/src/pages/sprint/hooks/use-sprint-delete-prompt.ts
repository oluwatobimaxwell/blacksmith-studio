import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { getErrorMessage } from '@blacksmith/api'
import type { Sprint } from '@blacksmith/api'
import { useDeleteSprint } from '@/api/hooks/sprints'

interface UseSprintDeletePromptArgs {
  sprint: Sprint | undefined
  /** Called after the delete succeeds — the detail page should
   *  navigate away (the row it was rendering is gone). */
  onDeleted: () => void
}

export interface SprintDeletePrompt {
  isOpen: boolean
  isSubmitting: boolean
  /** True when the sprint is `planned` or `archived` — the only
   *  states the server will accept the delete from. The kebab item
   *  uses this to enable/disable its entry point. */
  canDelete: boolean
  open: () => void
  onConfirm: () => void
  onClose: () => void
}

/** Drives the destructive "Delete sprint" confirm modal opened from
 *  the sprint header kebab. Hard delete — cascades to tasks, comments,
 *  members, events, and the ceremony Calls. Server refuses with 400
 *  on `active` / `completed` (must archive first to preserve history),
 *  which we mirror as a disabled kebab item rather than letting the
 *  user open a modal we know will fail. */
export function useSprintDeletePrompt({ sprint, onDeleted }: UseSprintDeletePromptArgs): SprintDeletePrompt {
  const toast = useToast()
  const del = useDeleteSprint()
  const [isOpen, setIsOpen] = useState(false)

  const canDelete = sprint?.status === 'planned' || sprint?.status === 'archived'

  const onConfirm = () => {
    if (!sprint) return
    del.mutate(
      { sprintId: sprint.id },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'Sprint deleted',
            description: `${sprint.name} is gone.`,
          })
          setIsOpen(false)
          onDeleted()
        },
        onError: (error) => {
          const data = getErrorMessage(error)
          toast({
            intent: 'danger',
            title: "Couldn't delete sprint",
            description: data || 'Something went wrong. Try again, or archive it first.',
          })
        },
      },
    )
  }

  return {
    isOpen,
    isSubmitting: del.isPending,
    canDelete: Boolean(canDelete),
    open: () => setIsOpen(true),
    onConfirm,
    onClose: () => setIsOpen(false),
  }
}
