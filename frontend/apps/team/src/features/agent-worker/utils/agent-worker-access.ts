/** Who may use a ticket's chat, which only its owner reads and writes: whether the reader is in it, whether a teammate
 *  is (or can be) on the ticket to answer, and which of the ticket's chats is the current one. */
export interface AgentWorkerAccess {
  canChat: boolean
  hasTeammate: boolean
  /** The current chat, whose turns the timeline shows; null before anyone has chatted. */
  chatId: string | null
}

/** Where the agent's turn waits on a ticket: the ticket, to name another one its teammate is finishing first, and
 *  whether the reader may ask again for a machine. */
export interface AgentWorkerWaiting {
  taskId: string
  canDecide: boolean
}
