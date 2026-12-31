import { RouteRefusal } from '@blacksmith/apps-sdk/server'

/** The longest note kept, in characters. */
export const NOTE_LIMIT = 2000

/** A note's text from a request's body, or a refusal the screen shows: a body with `text`, a string within the
 *  limit. */
export function noteInput(body: unknown): string {
  const text = (body as { text?: unknown } | undefined)?.text
  if (typeof text !== 'string') throw new RouteRefusal(400, 'Send the note as { "text": "…" }.')
  if (text.length > NOTE_LIMIT) throw new RouteRefusal(400, `A note can be at most ${NOTE_LIMIT} characters.`)
  return text
}
