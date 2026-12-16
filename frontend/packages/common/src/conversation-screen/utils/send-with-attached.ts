import type { ComposerSendPayload } from '@blacksmith/ui-kit'
import type { ComposerAttached } from '../types'

type Send = (payload: ComposerSendPayload) => void | Promise<void>

/** Sending from the composer, with what waits above it folded into the words and then taken off. */
export function sendWithAttached(send: Send, attached?: ComposerAttached): Send {
  if (!attached) return send
  return (payload) => {
    const text = attached.toMessage(payload.text)
    attached.clear()
    return send({ ...payload, text })
  }
}
