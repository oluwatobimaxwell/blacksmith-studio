import type { ComponentType, ReactNode } from 'react'
import type { NotificationBadgeTone } from '@blacksmith/ui-kit'
import type { SectionInfo } from '../sidebar-section'

export interface WorkspaceNavBadge {
  /** Accessible label — read by screen readers as the badge's meaning. */
  label: string
  tone: NotificationBadgeTone
  /** Numeric count. When set, the expanded badge renders as
   *  `{count}` with a colored pill; the collapsed variant renders as
   *  a dot at the same coordinates. Leave `undefined` for a pure dot. */
  count?: number
  /** Pill content that is not a count — "#3" for a leaderboard
   *  position. Wins over `count`. The collapsed rail still renders a
   *  dot: there is no room beside a 40px icon for anything wider than
   *  a number, and `label` carries the meaning to the tooltip. */
  text?: string
}

export interface WorkspaceNavItem {
  /** Stable key — the item's route path is a good default. */
  key: string
  label: string
  /** Pre-built href. Callers use their app's `buildPath()` to shape
   *  it — the primitive is app-agnostic. */
  to: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
  /** One-line description used inside the section's info dialog. */
  summary?: string
  /** How to decide whether the item is "active":
   *   - 'exact'  → pathname === to (use for root routes so children
   *                 don't keep the parent lit)
   *   - 'prefix' → pathname starts with to (default) */
  activeMatch?: 'exact' | 'prefix'
  /** Live badge — unread count, pending action, etc. Compute in the
   *  app (badges tend to need app-specific data). */
  badge?: WorkspaceNavBadge
}

export interface WorkspaceNavSection {
  /** Uppercase caption for the section (e.g. "Works", "Context").
   *  Omit for a group that needs no heading — see `SidebarSection`. */
  title?: string
  items: WorkspaceNavItem[]
  /** Optional info-dialog config. Auto-builds a description block
   *  from the section's items via `summary` when omitted. */
  info?: SectionInfo | { title: string; description: ReactNode }
  /** Drop the gap above the section: set on the leading section. */
  flushTop?: boolean
  /** When true, this section is pushed to the bottom of the sidebar
   *  (a flex spacer sits between the last top section and the first
   *  pinned section). Use for settings / danger groups the caller
   *  wants anchored at the foot. Multiple sections may share the
   *  flag — they stack together at the bottom in declaration order. */
  pinToBottom?: boolean
  /** `data-*` attributes for the rendered section — a guided tour's
   *  anchor, a test id, an analytics id. Data rather than JSX, so it
   *  is passed rather than spread. */
  data?: Record<string, string>
}
