import { MessageSquareCode } from 'lucide-react'
import pluralize from 'pluralize'
import { formatRelativeTime } from '@blacksmith/common/utils'
import type { CodeChatPick } from '../hooks/use-code-chat-picks'
import type { ChatWorkArea } from './chat-work'

/** The code chats started from a plain chat, as a section of its details, each opened in the studio. */
export function codeChatsWork(chats: readonly CodeChatPick[]): ChatWorkArea {
  return {
    id: 'code-chats',
    label: 'Code chats',
    summary: pluralize('chat', chats.length, true),
    items: chats.map((chat) => ({
      key: chat.id,
      icon: <MessageSquareCode size={14} aria-hidden />,
      label: chat.title,
      meta: formatRelativeTime(chat.startedAt),
      open: chat.onOpen,
    })),
  }
}
