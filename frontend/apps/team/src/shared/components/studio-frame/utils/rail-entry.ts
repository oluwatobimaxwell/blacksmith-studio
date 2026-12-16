import type { ComponentType, ReactNode } from 'react'
import type { RailBadge, RailMark } from './rail-label'

/** One page on a studio's rail. */
export interface RailEntry {
  key: string
  label: string
  /** The name on a phone's tab, where the full one would not fit, such as one saying what its count means; the full
   *  one is still what a screen reader says. */
  shortLabel?: string
  icon: ReactNode
  href: string
  isActive: boolean
  badge?: RailBadge
  mark?: RailMark
  /** The first of its group, so the rail draws a short rule before it. */
  startsSection?: boolean
  /** Down at the rail's foot, apart from the pages above; the first of them takes the space between. */
  atFoot?: boolean
  /** The guided tour's name for it, when a step points at it. */
  tourId?: string
  /** Its page's inner sidebar, drawn by the frame beside the page while it is open, and from the rail while the sidebar
   *  is folded away and the pointer rests on the entry; kept open once the page is opened from here. */
  sidebar?: ComponentType
  /** Not drawn in the rail, reached from elsewhere; its page still has its sidebar while open. */
  isHidden?: boolean
}
