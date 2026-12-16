import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { getErrorMessage } from '@blacksmith/api'
import type { Sprint } from '@blacksmith/api'
import { useArchiveSprint } from '@/api/hooks/sprints'

interface UseSprintArchivePromptArgs {
  sprint: Sprint | undefined
  /** Called after the archive succeeds. The detail page typically
   *  stays put — the row still exists, just with `status='archived'`
   *  — so this is usually a noop for navigation but a good place to
   *  e.g. close an open kebab. */
  onArchived?: () => void
}

export interface SprintArchivePrompt {
  isOpen: boolean
  isSubmitting: boolean
  open: () => void
  onConfirm: () => void
  onClose: () => void
}

/** Drives the "Archive sprint?" confirm modal opened from the sprint
 *  header kebab. The server accepts archive from any status (planned
 *  / active / completed / archived) so there's no `canArchive` gate
 *  — the menu item is always enabled. Idempotent on the already-
 *  archived case; the toast wording reflects that. */
export function useSprintArchivePrompt({ sprint, onArchived }: UseSprintArchivePromptArgs): SprintArchivePrompt {
  const toast = useToast()
  const archive = useArchiveSprint(sprint?.id)
  const [isOpen, setIsOpen] = useState(false)

  const onConfirm = () => {
    if (!sprint) return
    archive.mutate(
      { sprintId: sprint.id },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: sprint.status === 'archived' ? 'Already archived' : 'Sprint archived',
            description: `${sprint.name} is shelved. You can reopen it from the EM.`,
          })
          setIsOpen(false)
          onArchived?.()
        },
        onError: (error) => {
          const detail = getErrorMessage(error)
          toast({
            intent: 'danger',
            title: "Couldn't archive sprint",
            description: detail || 'Something went wrong. Try again.',
          })
        },
      },
    )
  }

  return {
    isOpen,
    isSubmitting: archive.isPending,
    open: () => setIsOpen(true),
    onConfirm,
    onClose: () => setIsOpen(false),
  }
}
