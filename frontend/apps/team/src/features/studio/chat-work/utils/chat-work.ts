import type { ReactNode } from 'react'

/** One thing the chat worked on in another tab: what it is, how it stands, and opening it there. */
export interface ChatWorkItem {
  key: string
  icon: ReactNode
  label: string
  /** At the row's end: how it stands, or how it came to the chat. */
  meta?: string
  /** Opens it in its tab; none where the chat has no such tab. */
  open?: () => void
}

/** What the chat worked on in one of the studio's tabs, as a section of its details. */
export interface ChatWorkArea {
  /** Which tab, for staying folded or open. */
  id: string
  label: string
  /** While folded: what is in it, in a few words. */
  summary: string
  items: ChatWorkItem[]
}
