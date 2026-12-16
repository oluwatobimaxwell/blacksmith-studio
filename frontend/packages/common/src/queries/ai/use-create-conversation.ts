import { aiConversationsCreateMutation, aiConversationsListQueryKey, useApiMutation } from '@blacksmith/api'

/**
 * Starts a new conversation. Body shape: kind, agent_slugs[], optional
 * project_id / title / extra_user_ids. Invalidates the conversation list
 * so the new thread appears in any list views.
 */
export function useCreateConversation() {
  return useApiMutation({
    ...aiConversationsCreateMutation(),
    invalidateKeys: [aiConversationsListQueryKey()],
  })
}
