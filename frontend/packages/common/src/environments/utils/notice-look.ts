import { CircleAlert, Info, Loader, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { EnvironmentNoticeTone } from './environment-notice'

/** How a notice of each tone shows: its glyph and the colour token of its line. */
export const NOTICE_LOOK: Record<EnvironmentNoticeTone, { icon: LucideIcon; color: string }> = {
  danger: { icon: CircleAlert, color: 'danger' },
  warning: { icon: TriangleAlert, color: 'warning' },
  working: { icon: Loader, color: 'ink.muted' },
  muted: { icon: Info, color: 'ink.faint' },
}
