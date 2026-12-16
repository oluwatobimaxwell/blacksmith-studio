import { useMemo } from 'react'
import { useChatQa, type ChatTarget } from '@/api/hooks/chat'

/**
 * The ticket's or the chat's test cases and how far they have got. Data only: marking and
 * adding live with the pieces that do them. The project channel's `qa` event
 * reads it again whenever it changes, whoever changed it.
 */
export function useTaskQaChecklist(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const { checklist } = useChatQa(target, { enabled })

  // Rebuilt only when the checklist itself changes.
  return useMemo(() => {
    const cases = checklist?.cases ?? []
    return {
      cases,
      progress: {
        total: checklist?.total ?? 0,
        passed: checklist?.passed ?? 0,
        failed: checklist?.failed ?? 0,
        left: checklist?.left ?? 0,
      },
      /** Anyone on the project, while the ticket is open: the server's answer. */
      canMark: checklist?.can_mark ?? false,
      /** Whether the cases decide when the ticket closes and merges: the server's answer. */
      gates: checklist?.gates ?? false,
    }
  }, [checklist])
}

export type TaskQaChecklist = ReturnType<typeof useTaskQaChecklist>
