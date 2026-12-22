import type { ReactNode } from 'react'
import type { RailAlert, RailEntry } from '@/shared/components/studio-frame'

/** One page as the sidebar lists it. */
export interface SidebarRow {
  key: string
  href: string
  icon: ReactNode
  /** What the row says. */
  label: string
  /** What a screen reader says, such as what its count means. */
  ariaLabel: string
  isActive: boolean
  /** How many wait there, at the end of its row. */
  count?: number
  /** How its subject stands when it wants a look, in place of a count. */
  alert?: RailAlert
  tourId?: string
}

/** A project's page as a sidebar row, under its short name, with how many wait there. */
export function sidebarRowOf(entry: RailEntry): SidebarRow {
  return {
    key: entry.key,
    href: entry.href,
    icon: entry.icon,
    label: entry.shortLabel ?? entry.label,
    ariaLabel: entry.label,
    isActive: entry.isActive,
    count: entry.badge?.count,
    alert: entry.alert,
    tourId: entry.tourId,
  }
}

/** How many pages the sidebar shows before the rest go under More. */
export const SHOWN_SIDEBAR_ROWS = 3

/** The sidebar's pages split into those it shows and those under More, which is current while one of its own is and
 *  carries how many wait across them. */
export function splitSidebarRows(rows: readonly SidebarRow[], shown = SHOWN_SIDEBAR_ROWS) {
  const more = rows.slice(shown)
  return {
    shown: rows.slice(0, shown),
    more,
    isMoreActive: more.some((row) => row.isActive),
    moreCount: more.reduce((sum, row) => sum + (row.count ?? 0), 0),
  }
}
