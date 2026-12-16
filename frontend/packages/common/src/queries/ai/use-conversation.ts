import { aiConversationsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Retrieves a single AI conversation by id (participants + metadata, not
 * the message stream — use `useMessages` for that).
 */
export function useConversation(id: string | undefined) {
  return useApiQuery({
    ...aiConversationsRetrieveOptions({ path: { id: id ?? '' } }),
    enabled: !!id,
  })
}
