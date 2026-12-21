import { useMemo } from 'react'
import type { ToolCardView } from '@blacksmith/common/tool-cards'
import { PLAIN_CHAT_AGENT } from '@/api/hooks/project-chats'
import { useSessionCast } from '@/features/agent-worker/hooks/use-session-cast'
import type { ChatTools } from '@/features/studio/conversation/components/chat-tools-context'
import { plainStarterPrompts } from '../utils/plain-chat-intro'
import type { GoToStudio } from './use-go-to-studio'
import type { PlainChatAttached } from './use-plain-chat-attached'
import { usePlainChatComposer } from './use-plain-chat-composer'
import { usePlainChatOutbox } from './use-plain-chat-outbox'
import { usePlainChatRenderer } from './use-plain-chat-renderer'
import { usePlainChatThread } from './use-plain-chat-thread'

interface Args {
  projectId: string
  chatId: string
  starters: readonly string[]
  cardViews?: Readonly<Record<string, ToolCardView>>
  studio: GoToStudio
  attached: PlainChatAttached
}

/** A plain chat drawn as the studio draws a code chat: its turns and messages, the people in it, its box, how it
 *  draws its own tools' cards, and what was sent to it from beside it going out. */
export function usePlainChatView({ projectId, chatId, starters, cardViews, studio, attached }: Args) {
  const { cast, currentUserId } = useSessionCast(projectId, PLAIN_CHAT_AGENT)
  const pageCardTools = useMemo(() => Object.keys(cardViews ?? {}), [cardViews])
  const thread = usePlainChatThread({ projectId, chatId, currentUserId, pageCardTools })
  const composer = usePlainChatComposer({ chatId, attached, send: thread.send })
  const renderToolUse = usePlainChatRenderer(studio, cardViews)
  const tools = useMemo<ChatTools>(() => ({ projectId, renderToolUse }), [projectId, renderToolUse])
  usePlainChatOutbox(attached, thread.send, !thread.isLoading)
  const outbox = useMemo(() => ({ retry: thread.retry }), [thread.retry])
  return {
    ...thread,
    cast,
    currentUserId,
    composer,
    tools,
    /** Its history is still on its way. */
    isLoading: thread.isLoading,
    outbox,
    starterPrompts: useMemo(() => plainStarterPrompts(starters), [starters]),
    resend: (text: string) => void thread.send({ text, attachments: [] }),
  }
}

export type PlainChatView = ReturnType<typeof usePlainChatView>
