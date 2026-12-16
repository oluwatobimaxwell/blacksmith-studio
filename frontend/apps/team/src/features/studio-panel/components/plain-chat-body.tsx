import { Skeleton } from '@blacksmith/ui-kit'
import type { PlainChatAttached } from '../hooks/use-plain-chat-attached'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { AttachedPlainChat } from './attached-plain-chat'

interface Props {
  projectId: string
  panel: PlainChatPanel
  attached: PlainChatAttached
}

/** The plain chat shown in the panel, what was dropped on it waiting above its box, and what was sent
 *  to it from beside the panel going out. */
export function PlainChatBody({ projectId, panel, attached }: Props) {
  if (!panel.chat) return <Skeleton m="lg" height="240px" borderRadius="md" />
  return (
    <AttachedPlainChat
      projectId={projectId}
      chatId={panel.chat.id}
      starters={panel.kind.starters}
      cardViews={panel.kind.cardViews}
      studio={panel.studio}
      attached={attached}
    />
  )
}
