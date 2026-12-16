const CHANNEL = 'blacksmith:browser-notices'

/** Tells this browser's other tabs which notifications a visible tab is already showing, so none of them pops it
 *  up. Every tab hears an arrival at about the same moment; the hidden ones wait `SEEN_WAIT_MS` for word first. */
export interface SeenInTabs {
  tell: (id: string) => void
  has: (id: string) => boolean
  close: () => void
}

export const SEEN_WAIT_MS = 300

export function seenInTabs(): SeenInTabs {
  const seen = new Set<string>()
  if (typeof BroadcastChannel === 'undefined') {
    return { tell: () => undefined, has: (id) => seen.has(id), close: () => undefined }
  }
  const channel = new BroadcastChannel(CHANNEL)
  channel.onmessage = (event: MessageEvent<string>) => seen.add(event.data)
  return {
    tell: (id) => channel.postMessage(id),
    has: (id) => seen.has(id),
    close: () => channel.close(),
  }
}
