import { useState } from 'react'
import { useFailureToast } from '@blacksmith/common/hooks'
import type { Callbacks } from '@blacksmith/common/utils'

/** What deletes one chat by its id. */
interface ChatRemover {
  remove: (chatId: string, callbacks?: Callbacks<void>) => void
  isPending: boolean
}

/** Deleting a chat once it is confirmed; the one shown, when it goes, gives way to the default. */
export function usePanelDelete(remover: ChatRemover, shownId: string | null, showDefault: () => void) {
  const failed = useFailureToast()
  const [deleting, setDeleting] = useState<string | null>(null)
  return {
    /** The chat waiting for its deletion to be confirmed, or null. */
    deleting,
    askToDelete: setDeleting,
    cancelDelete: () => setDeleting(null),
    confirmDelete: () => {
      if (!deleting) return
      remover.remove(deleting, {
        onSuccess: () => {
          if (deleting === shownId) showDefault()
          setDeleting(null)
        },
        onError: failed("Couldn't delete the chat"),
      })
    },
    isRemoving: remover.isPending,
  }
}

export type PanelDelete = ReturnType<typeof usePanelDelete>
