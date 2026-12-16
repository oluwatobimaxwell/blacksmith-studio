import { useMemo, useRef } from 'react'
import { agentSenderId } from '@blacksmith/common/utils'
import { useConversationThread } from '@blacksmith/common/hooks'
import { PLAIN_CHAT_AGENT } from '@/api/hooks/project-chats'
import { keepUnchanged } from '@/features/studio/conversation/utils/keep-unchanged'
import { plainChatTimeline } from '@/features/studio/conversation/utils/plain-chat/plain-chat-timeline'
import type { TimelineItem } from '@/features/studio/conversation/utils/timeline-types'
import { isPersonMessage, plainCardTools } from '../utils/plain-chat-senders'

const AGENT_ID = agentSenderId(PLAIN_CHAT_AGENT)

interface Args {
  chatId: string
  currentUserId: number | null
  /** The page's own tools, drawn as their cards. */
  pageCardTools: readonly string[]
}

/** A plain chat as the turns and messages the studio draws, its history loaded a page at a time; entries that read the
 *  same keep their identity, so a new message redraws only what it changed. */
export function usePlainChatThread({ chatId, currentUserId, pageCardTools }: Args) {
  const thread = useConversationThread(chatId, AGENT_ID, {
    mentionableSlugs: [PLAIN_CHAT_AGENT],
    currentUserId: currentUserId ?? undefined,
  })
  const drawn = useRef<readonly TimelineItem[] | null>(null)
  const items = useMemo(() => {
    const messages = thread.allMessages.filter((message) => !message.isDeleted)
    drawn.current = keepUnchanged(
      drawn.current,
      plainChatTimeline(messages, { isPerson: isPersonMessage, isCard: plainCardTools(pageCardTools) }),
    )
    return drawn.current
  }, [thread.allMessages, pageCardTools])
  return {
    items,
    isLoading: thread.isLoadingMessages,
    older: { hasOlder: thread.hasOlder, isFetching: thread.isFetchingOlder, onLoad: thread.onLoadOlder },
    send: thread.onSend,
    /** Sends a message that did not go again. */
    retry: thread.retryMessage,
  }
}
