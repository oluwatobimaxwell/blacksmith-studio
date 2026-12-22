/** A small number on a rail icon, such as how many files changed: in the accent, red for something wrong, amber for
 *  something to look at. */
export interface RailBadge {
  count: number
  tone?: 'accent' | 'danger' | 'warning'
}

/** How a page's subject stands when it wants a look: amber to look at, red for trouble, and why in words. */
export interface RailAlert {
  tone: 'warning' | 'danger'
  text: string
}

/** A dot on a rail icon: something is working there, or there is something new. */
export type RailMark = 'working' | 'new'
