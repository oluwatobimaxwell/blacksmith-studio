import { useFindOrCreateConversation, type FindOrCreateConversationConfig } from '../../queries/ai'

export interface ConversationSourceProps {
  /** An already-resolved conversation id. Skips find-or-create entirely. */
  conversationId?: string
  /** Find-or-create the conversation from this configuration. */
  findOrCreate?: FindOrCreateConversationConfig
}

export interface ConversationSourceResult {
  conversationId: string | null
  isBootstrapping: boolean
  error: string | null
}

/** What the hook is handed when there is nothing to resolve. The hook
 *  runs unconditionally to satisfy the rules of hooks and is gated by
 *  `enabled`, so this is never actually requested. */
const IDLE_CONFIG: FindOrCreateConversationConfig = {
  kind: 'one_to_one' as FindOrCreateConversationConfig['kind'],
  projectId: undefined,
  agentSlugs: [],
}

/**
 * Resolves a conversation id from one of two sources:
 *   - An explicit `conversationId` prop (consumer-managed).
 *   - A `findOrCreate` config that the screen handles internally.
 *
 * Always runs `useFindOrCreateConversation` to satisfy the rules of
 * hooks, but gates it via `enabled` when an explicit id is provided
 * or no find-or-create config exists.
 */
export function useConversationSource({
  conversationId,
  findOrCreate,
}: ConversationSourceProps): ConversationSourceResult {
  const shouldFindOrCreate = !conversationId && !!findOrCreate

  // Forwarded whole rather than field by field. Listing the fields
  // meant every field added to `FindOrCreateConversationConfig` had to
  // be added here too, and nothing said so: the literal still satisfied
  // the type because the new fields were optional, so a sprint-scoped
  // config arrived here complete and left as an ordinary DM lookup.
  // Spreading makes the seam pass through whatever the config carries.
  const findOrCreateResult = useFindOrCreateConversation({
    ...IDLE_CONFIG,
    ...findOrCreate,
    enabled: shouldFindOrCreate && (findOrCreate?.enabled ?? true),
  })

  if (conversationId) {
    return { conversationId, isBootstrapping: false, error: null }
  }

  return findOrCreateResult
}
