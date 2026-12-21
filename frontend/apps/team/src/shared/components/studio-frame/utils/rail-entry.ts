import type { ReactNode } from 'react'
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
  /** Not listed, reached from elsewhere, such as the settings from the project's menu. */
  isHidden?: boolean
}
