import type { TunnelAnswer } from './tunnel-messages.js'

/** Base64 characters a message carries at most, well inside the 1 MB Studio's websocket server takes. */
export const PART_SIZE = 512 * 1024

/** An answer as the messages that carry it: one, or for a big body, `parts` messages of the same id, in order, each
 *  with a piece of it, which Studio joins. */
export function answerParts(id: string, answer: TunnelAnswer): object[] {
  if (answer.body.length <= PART_SIZE) return [{ type: 'answer', id, ...answer }]
  const pieces: string[] = []
  for (let at = 0; at < answer.body.length; at += PART_SIZE) pieces.push(answer.body.slice(at, at + PART_SIZE))
  return pieces.map((body) => ({ type: 'answer', id, ...answer, body, parts: pieces.length }))
}
