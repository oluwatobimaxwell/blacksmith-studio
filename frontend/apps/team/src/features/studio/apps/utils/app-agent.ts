/** The chat's agent as an app's tab sees it: the app it is at work on now, stopping it, and asking it for a change. */
export interface AppAgent {
  /** The manifest id of the app it is at work on now; '' when none. */
  atWorkOn: string
  name: string
  /** Its mark, moving as it works. */
  avatar?: string
  /** Stops the reply under way. */
  stop: () => void
  /** Sends the chat a message, with a picture if given, and shows the chat; null where the reader cannot chat. */
  ask: ((text: string, picture?: File) => void) | null
}
