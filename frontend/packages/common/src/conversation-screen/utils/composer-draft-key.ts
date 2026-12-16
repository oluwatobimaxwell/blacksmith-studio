const COMPOSER_DRAFT_PREFIX = 'composer-draft'

/** Per-thread localStorage slot for an unsent composer draft. Null
 *  until the conversation resolves, which keeps the draft in memory
 *  rather than writing it under a placeholder id. */
export function composerDraftKey(conversationId: string | null): string | null {
  return conversationId ? `${COMPOSER_DRAFT_PREFIX}:${conversationId}` : null
}
