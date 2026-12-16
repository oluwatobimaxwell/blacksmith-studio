/** Where a set of pages is open and how it moves: the app's address on their own pages, or a studio tab's own state,
 *  which leaves the address alone. */
export interface Place {
  /** The address open. */
  pathname: string
  go: (href: string, options?: { replace?: boolean }) => void
  /** It moves in place, as a tab's own, rather than through the app's address. */
  inPlace: boolean
}
