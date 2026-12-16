import { useCallback } from 'react'
import { useEditMessage } from '../../../queries/ai'
import { useUnsendMessage } from '../../../queries/ai'

export interface UseMessageActionsResult {
  editMessage: (messageId: string, text: string) => void
  unsendMessage: (messageId: string) => void
}

export function useMessageActions(conversationId: string | null): UseMessageActionsResult {
  const editMutation = useEditMessage(conversationId ?? undefined)
  const unsendMutation = useUnsendMessage(conversationId ?? undefined)

  const editMessage = useCallback(
    (messageId: string, text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      editMutation.mutate({ messageId, content: trimmed })
    },
    [editMutation],
  )

  const unsendMessage = useCallback(
    (messageId: string) => {
      unsendMutation.mutate({ messageId })
    },
    [unsendMutation],
  )

  return { editMessage, unsendMessage }
}
