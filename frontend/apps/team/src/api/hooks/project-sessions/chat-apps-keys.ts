import { projectSessionsCodebasesListQueryKey } from '@blacksmith/api'
import { projectSessionsListsKeyPrefixes } from './session-keys'

/** What to read again when a chat's apps change: the chats, which carry them, and the codebases it could work on. */
export function chatAppsKeys(sessionId: string) {
  return [...projectSessionsListsKeyPrefixes(), projectSessionsCodebasesListQueryKey({ path: { id: sessionId } })]
}
