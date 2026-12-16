import {
  aiConversationsCreateMutation,
  aiConversationsListQueryKey,
  ConversationKindEnum,
  useApiMutation,
  type Conversation,
} from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { PLAIN_CHAT_AGENT } from './plain-chat-agent'

/** A new, empty plain chat with the agent on the project. */
export function useStartProjectChat(projectId: string) {
  const mutation = useApiMutation({
    ...aiConversationsCreateMutation(),
    invalidateKeys: [aiConversationsListQueryKey()],
  })
  return {
    ...mutation,
    start: (callbacks?: Callbacks<Conversation>) =>
      mutation.mutate(
        { body: { kind: ConversationKindEnum.PROJECT_CHAT, agent_slugs: [PLAIN_CHAT_AGENT], project_id: projectId } },
        callbacks,
      ),
  }
}
