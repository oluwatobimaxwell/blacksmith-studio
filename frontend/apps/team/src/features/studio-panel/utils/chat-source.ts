/** Where a page keeps which chat it shows: the studio, in its path. Empty for a new chat. */
export interface ChatSource {
  sessionId: string
  /** Turns to another chat; `replace` for the new chat's own address once it is made, so Back does not return to it. */
  show: (sessionId: string, options?: { replace?: boolean }) => void
  /** Whether the studio is on screen, so a chat handed work turns it to that chat; on another page it stays put. */
  isShown?: boolean
}
