import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { useCompleteSprintWhenReady } from '@/api/hooks/sprints'
import { canCompleteSprint } from '../utils'

interface UseSprintCompletionPromptArgs {
  sprint: Sprint | undefined
}

export interface SprintCompletionPrompt {
  isOpen: boolean
  isSubmitting: boolean
  /** True when the server gate (`active` + zero open tasks) is met —
   *  both the completion banner and the header kebab read this to
   *  decide whether the transition is on offer. */
  canComplete: boolean
  open: () => void
  onConfirm: () => void
  onClose: () => void
}

/** Drives the "Complete sprint" confirm modal, opened from the
 *  completion banner above the board or from the header kebab.
 *
 *  No reactive auto-pop. Finishing the last task used to raise this
 *  dialog by itself the moment the counts flipped — an interruption
 *  at the exact moment the reader wanted to look at what they had
 *  just finished. The banner says so instead, and the dialog now
 *  only ever answers a click, like every other sprint transition. */
export function useSprintCompletionPrompt({ sprint }: UseSprintCompletionPromptArgs): SprintCompletionPrompt {
  const toast = useToast()
  const complete = useCompleteSprintWhenReady()
  const [isOpen, setIsOpen] = useState(false)

  const onConfirm = () => {
    if (!sprint) return
    complete.mutate(
      { sprintId: sprint.id },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'Sprint completed',
            description: `${sprint.name} is wrapped up.`,
          })
          setIsOpen(false)
        },
        onError: (error) => {
          toast({
            intent: 'danger',
            title: 'Could not complete the sprint',
            description: error.message,
          })
        },
      },
    )
  }

  return {
    isOpen,
    isSubmitting: complete.isPending,
    canComplete: canCompleteSprint(sprint),
    open: () => setIsOpen(true),
    onConfirm,
    onClose: () => setIsOpen(false),
  }
}
