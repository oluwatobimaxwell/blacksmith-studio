import type { TunnelAnswer } from './tunnel-messages.js'

/** Base64 characters a message carries at most, well inside the 1 MB Studio's websocket server takes. */
export const PART_SIZE = 512 * 1024

/** Parts Studio joins at most (`TunnelAnswerParts.MOST`); a bigger answer is refused here, not sent. */
export const MOST_PARTS = 64

const TOO_BIG: TunnelAnswer = { status: 413, content_type: 'text/plain', body: '' }

/** An answer as the messages that carry it: one, or for a big body, `parts` messages of the same id, in order, each
 *  with a piece of it, which Studio joins. A body past what Studio joins is answered too big. */
export function answerParts(id: string, answer: TunnelAnswer): object[] {
  if (answer.body.length <= PART_SIZE) return [{ type: 'answer', id, ...answer }]
  const count = Math.ceil(answer.body.length / PART_SIZE)
  if (count > MOST_PARTS) return [{ type: 'answer', id, ...TOO_BIG }]
  return Array.from({ length: count }, (_, index) => ({
    type: 'answer',
    id,
    ...answer,
    body: answer.body.slice(index * PART_SIZE, (index + 1) * PART_SIZE),
    parts: count,
  }))
}
