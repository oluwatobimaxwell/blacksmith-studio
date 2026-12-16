import { useState } from 'react'

/** A reply being written: what is typed, and sending it, which empties the box. */
export function useReplyBox(onReply: (body: string) => void) {
  const [body, setBody] = useState('')
  const text = body.trim()
  return {
    body,
    setBody,
    canSend: text.length > 0,
    send: () => {
      if (!text) return
      onReply(text)
      setBody('')
    },
  }
}
