import type { RefObject } from 'react'

/** Posts a message to a frame, to its own origin alone; nothing with no origin or no frame yet. */
export function postToFrame(frame: RefObject<HTMLIFrameElement | null>, origin: string, message: object | null) {
  if (message && origin) frame.current?.contentWindow?.postMessage(message, origin)
}
