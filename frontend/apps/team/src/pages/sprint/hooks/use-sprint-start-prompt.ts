import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { getErrorMessage } from '@blacksmith/api'
import type { Sprint } from '@blacksmith/api'
import { useStartSprintWhenReady } from '@/api/hooks/sprints'

interface UseSprintStartPromptArgs {
  sprint: Sprint | undefined
}

export interface SprintStartPrompt {
  isOpen: boolean
  isSubmitting: boolean
  /** True when the sprint is in `planned` — the only state the server
   *  will accept the transition from — and no longer waiting for its
   *  proposal to be accepted. The kebab item uses this to
   *  enable/disable its entry point. */
  canStart: boolean
  open: () => void
  onConfirm: () => void
  onClose: () => void
}

/** Drives the manual "Start sprint" confirm modal opened from the
 *  sprint header kebab. No reactive auto-pop — starting a sprint is
 *  an intentional act, not a side effect of finishing tasks. */
export function useSprintStartPrompt({ sprint }: UseSprintStartPromptArgs): SprintStartPrompt {
  const toast = useToast()
  const start = useStartSprintWhenReady()
  const [isOpen, setIsOpen] = useState(false)

  // A proposed sprint has no tickets or ceremonies until it is
  // accepted, so starting it is not on offer while it waits.
  const canStart = sprint?.status === 'planned' && !sprint.awaiting_acceptance

  const onConfirm = () => {
    if (!sprint) return
    start.mutate(
      { sprintId: sprint.id },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'Sprint started',
            description: `${sprint.name} is live. Get to work.`,
          })
          setIsOpen(false)
        },
        onError: (error) => {
          const data = getErrorMessage(error)
          toast({
            intent: 'danger',
            title: 'Could not start the sprint',
            // `getErrorMessage` always returns a sentence, so the
            // chain that used to follow could never be reached.
            description: data,
          })
        },
      },
    )
  }

  return {
    isOpen,
    isSubmitting: start.isPending,
    canStart,
    open: () => setIsOpen(true),
    onConfirm,
    onClose: () => setIsOpen(false),
  }
}
