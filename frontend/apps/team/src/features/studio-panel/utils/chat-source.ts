/** Where a page keeps which chat it shows, when not in the query: the studio, in its path. Empty for the one the
 *  person was last in. */
export interface ChatSource {
  sessionId: string
  show: (sessionId: string) => void
}
