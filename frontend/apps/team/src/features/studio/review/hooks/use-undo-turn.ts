import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useUndoChatPush, type ChatTarget } from '@/api/hooks/chat'

/** Undoing one turn, once the reader confirms: the teammate is asked, in the chat, to revert what it pushed. */
export function useUndoTurn(target: ChatTarget, teammateName: string) {
  const toast = useToast()
  const confirm = useDisclosure()
  const undo = useUndoChatPush(target)
  return {
    confirm,
    isSending: undo.isPending,
    send: (pushId: string) =>
      undo.mutate(pushId, {
        onSuccess: () => {
          confirm.onClose()
          toast({
            intent: 'success',
            title: `Asked ${teammateName} to undo that turn`,
            description: 'It shows in the chat as a turn of its own.',
          })
        },
        onError: (error) => {
          confirm.onClose()
          toast({ intent: 'danger', title: 'Could not ask for the undo', description: error.message })
        },
      }),
  }
}

export type UndoTurn = ReturnType<typeof useUndoTurn>
