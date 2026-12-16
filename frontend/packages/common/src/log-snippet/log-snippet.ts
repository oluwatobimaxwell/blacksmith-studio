/** Where a log's lines came from, as the viewer that shows them knows it: which log, of what, and the ids the agent's
 *  log tools take, so it can read on from there. */
export interface LogSource {
  key: string
  /** Which log: "Build log", "Running logs". */
  title: string
  /** Of what, in words: "deploy eb928c9 of main on Staging". */
  where: string
  /** The ids to look it up by: "deployment 3f2…, environment Staging". */
  ids: string
}

/** Lines picked from a log and handed to a chat to look into, with where they came from. */
export interface LogSnippet extends LogSource {
  /** Which of the log's lines: "lines 571–589", or "22:50:34–22:50:39" for a log timed rather than numbered. */
  range: string
  /** Each line as the log showed it: its number or time, the service that printed it, and what it printed. */
  lines: string[]
  /** What the developer asked about them, when added to the chat with a word of their own. */
  note?: string
}

/** How lines picked from a log reach the chat beside it: added to its next message, or sent as one now. */
export interface LogHandoff {
  /** Who a message sent now goes to: "Send to Aleks". */
  to: string
  attach: (snippet: LogSnippet) => void
  send: (snippet: LogSnippet) => void
}
