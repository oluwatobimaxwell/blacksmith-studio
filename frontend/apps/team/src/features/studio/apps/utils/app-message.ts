import type { StudioKind } from '../types'

/** The bridge method a screen writes a message for the chat with, as MCP Apps names it. */
export const APP_MESSAGE_METHOD = 'ui/message'

/** The longest message a screen may write. */
export const APP_MESSAGE_LONGEST = 8000

/** What an app may write in, from its manifest's `calls`: a plain chat, or a code chat (a ticket's included). */
export const chatCallOf = (kind: StudioKind): 'chat' | 'session' => (kind === 'chat' ? 'chat' : 'session')

/** The words of a screen's message, its text parts together; null where it has none or too many. */
export function appMessageOf(params: unknown): string | null {
  const content = (params as { content?: unknown } | null)?.content
  if (!Array.isArray(content)) return null
  const text = content
    .filter((part): part is { type: 'text'; text: string } => part?.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n\n')
    .trim()
  return text && text.length <= APP_MESSAGE_LONGEST ? text : null
}

/** The draft with an app's message after what the person had written. */
export const draftWithMessage = (draft: string, message: string) => [draft.trim(), message].filter(Boolean).join('\n\n')
