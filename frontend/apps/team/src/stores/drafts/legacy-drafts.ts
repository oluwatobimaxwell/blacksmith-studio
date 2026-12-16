import { takeLegacyKeys } from '../persistence'
import { DRAFTS_KEY } from './drafts-key'

/** Drafts were once kept one key a chat, as `studio:<chat id>` holding the text; the chat's other keys have more after
 *  the id. */
const LEGACY_KEY = /^studio:([^:]+)$/

/** The drafts kept the old way, by chat, to carry into the drafts store once. */
export function takeLegacyDrafts(): Record<string, string> {
  return takeLegacyKeys(DRAFTS_KEY, LEGACY_KEY, (raw) => {
    const parsed: unknown = JSON.parse(raw || 'null')
    return typeof parsed === 'string' && parsed ? parsed : null
  })
}
