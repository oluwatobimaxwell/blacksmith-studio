import type { FlowBoard } from '@blacksmith/api'

/** Of the board as last read and as last sent live, the one the server read later: each says when its Done starts,
 *  counted back from the moment it was read, so a later `done_since` is a later read. A board sent before a refetch
 *  never hides the fresher one. */
export function newestBoard(fetched: FlowBoard | undefined, sent: FlowBoard | undefined): FlowBoard | undefined {
  if (!fetched || !sent) return fetched ?? sent
  return Date.parse(sent.done_since) > Date.parse(fetched.done_since) ? sent : fetched
}
