import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useRebuildChatSandbox, type ChatTarget } from '@/api/hooks/chat'
import { REBUILD_DONE } from '../utils/rebuild-copy'

/** Rebuilding a ticket's or a project session's sandbox, once the reader confirms, and saying how it went. */
export function useSandboxRebuild(target: ChatTarget, onDone?: () => void) {
  const toast = useToast()
  const confirm = useDisclosure()
  const rebuild = useRebuildChatSandbox(target)
  return {
    confirm,
    isRebuilding: rebuild.isPending,
    rebuild: () =>
      rebuild.mutate(undefined, {
        onSuccess: ({ outcome }) => {
          confirm.onClose()
          onDone?.()
          toast({ intent: 'success', ...REBUILD_DONE[outcome] })
        },
        onError: (error) => {
          confirm.onClose()
          toast({ intent: 'danger', title: 'Could not rebuild the agent computer', description: error.message })
        },
      }),
  }
}
