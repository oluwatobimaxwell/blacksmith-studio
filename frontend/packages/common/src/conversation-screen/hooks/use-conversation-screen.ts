import { useCallback, useMemo } from 'react'
import { useAuth } from '@blacksmith/auth'
import { useConversationThread } from '../../hooks'
import { useMe } from '../../hooks/use-me'
import { agentSenderId } from '../../utils'
import { buildParticipants } from '../utils'
import type { ConversationScreenProps, ConversationScreenState } from '../types'
import { useAskParam } from './use-ask-param'
import { useAutoSendOnReady } from './use-auto-send-on-ready'
import { useConversationSource } from './use-conversation-source'
import { useOnConversationReady } from './use-on-conversation-ready'

export function useConversationScreen({
  conversationId: conversationIdProp,
  findOrCreate,
  onConversationReady,
  agents,
  autoSendOnReady,
  onAutoStart,
  isLoading = false,
  errorMessage,
}: ConversationScreenProps): ConversationScreenState {
  const source = useConversationSource({
    conversationId: conversationIdProp,
    findOrCreate,
  })

  useOnConversationReady(source.conversationId, onConversationReady)

  const primaryAgentSenderId = useMemo(() => {
    const slug = agents?.[0]?.slug ?? findOrCreate?.agentSlugs?.[0]
    return slug ? agentSenderId(slug) : agentSenderId('unknown')
  }, [agents, findOrCreate?.agentSlugs])

  const mentionableSlugs = useMemo(() => (agents ?? []).map((a) => a.slug), [agents])

  const { user } = useAuth()
  const { data: me } = useMe()
  const currentUserId = user?.id ? Number(user.id) : undefined

  const thread = useConversationThread(source.conversationId, primaryAgentSenderId, { mentionableSlugs, currentUserId })

  const participants = useMemo(
    () => buildParticipants(agents ?? [], user, me?.avatar_url, thread.humanSenders, findOrCreate?.agentSlugs ?? []),
    [agents, user, me?.avatar_url, thread.humanSenders, findOrCreate?.agentSlugs],
  )

  const send = useCallback(
    async (text: string) => {
      await thread.onSend({ text, attachments: [] })
    },
    [thread],
  )

  const [ask, consumeAsk] = useAskParam({ onAutoStart })

  useAutoSendOnReady({
    text: autoSendOnReady ?? ask,
    conversationId: source.conversationId,
    isReady: !thread.isLoadingMessages,
    send,
    onSent: consumeAsk,
  })

  return {
    conversationId: source.conversationId,
    isBootstrapping: source.isBootstrapping,
    participants,
    thread,
    send,
    errorMessage: errorMessage ?? source.error ?? thread.errorMessage ?? null,
    isLoading: isLoading || source.isBootstrapping,
  }
}
