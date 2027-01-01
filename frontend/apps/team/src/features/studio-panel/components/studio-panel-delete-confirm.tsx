import { ConfirmModal } from '@blacksmith/ui-kit'
import type { PanelDelete } from '../hooks/use-panel-delete'

/** What deleting a studio chat does. */
const STUDIO_CHAT_GOES =
  'It leaves your history, and its session and agent computer end. Anything it pushed stays on its branch.'

interface Props {
  chats: PanelDelete
  /** What deleting the chat does. */
  description?: string
}

/** Asks before a chat is deleted from the history. */
export function StudioPanelDeleteConfirm({ chats, description = STUDIO_CHAT_GOES }: Props) {
  return (
    <ConfirmModal
      isOpen={chats.deleting !== null}
      onClose={chats.cancelDelete}
      onConfirm={chats.confirmDelete}
      title="Delete this chat?"
      description={description}
      confirmLabel="Delete"
      intent="danger"
      isLoading={chats.isRemoving}
    />
  )
}
