import type { ReactNode } from 'react'
import type { RailAlert, RailBadge, RailMark } from './rail-label'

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
  /** How the page's subject stands when it wants a look, as a dot in its colour with the words on hover. */
  alert?: RailAlert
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
