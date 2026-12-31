import { takeLegacyKeys } from '../persistence'
import { ATTACHMENTS_KEY } from './attachments-key'

/** Attachments were once kept one key a list: a code chat's as `studio:<chat id>:<kind>`, the plain chat's as
 *  `agent:plain-chat:<project id>:<kind>`. The key is the list's id still. */
const LEGACY_KEY =
  /^((?:studio|agent:plain-chat):.+:(?:references|design-notes|code-notes|threats|docs|logs|app-cards|tickets))$/

/** The lists kept the old way, by their keys, to carry into the attachments store once; an empty one is let go. */
export function takeLegacyAttachments(): Record<string, readonly unknown[]> {
  return takeLegacyKeys(ATTACHMENTS_KEY, LEGACY_KEY, (raw) => {
    const parsed: unknown = JSON.parse(raw || 'null')
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null
  })
}
