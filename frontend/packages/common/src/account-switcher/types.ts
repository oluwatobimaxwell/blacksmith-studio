import type { ReactNode } from 'react'

/** A workspace as the switcher shows it: its name, and one line under
 *  it saying what the caller is there ("Owner", "Personal", "Member"). */
export interface AccountWorkspace {
  id: string
  name: string
  subtitle: string
}

/** One row of the account popup. */
export interface AccountLink {
  key: string
  label: string
  icon: ReactNode
  onClick: () => void
  /** Right of the label: a count, a live dot. */
  badge?: ReactNode
  /** The row is where the caller already is. */
  isCurrent?: boolean
}

/** Rows that belong together, a hairline above and below. A title names
 *  what they are about, so each row needn't say it again. */
export interface AccountLinkGroup {
  key: string
  title?: string
  links: AccountLink[]
}

export type ColorModeChoice = 'light' | 'dark'
