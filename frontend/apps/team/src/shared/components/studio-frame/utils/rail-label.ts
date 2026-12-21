/** A small number on a rail icon, such as how many files changed: in the accent, red for something wrong, amber for
 *  something to look at. */
export interface RailBadge {
  count: number
  tone?: 'accent' | 'danger' | 'warning'
}

/** A dot on a rail icon: something is working there, or there is something new. */
export type RailMark = 'working' | 'new'
